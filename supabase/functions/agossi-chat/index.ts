import { createClient } from 'jsr:@supabase/supabase-js@2'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const MAX_MESSAGES = 10
const MAX_MESSAGE_LENGTH = 700
const DEFAULT_QWEN_URL = 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions'
const DEFAULT_QWEN_MODEL = 'qwen-plus'

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return []
  return input
    .slice(-MAX_MESSAGES)
    .filter(
      (item): item is ChatMessage =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as ChatMessage).role === 'user' || (item as ChatMessage).role === 'assistant') &&
        typeof (item as ChatMessage).content === 'string',
    )
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, MAX_MESSAGE_LENGTH),
    }))
    .filter((item) => item.content.length > 0)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Méthode non autorisée.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const qwenApiKey = Deno.env.get('QWEN_API_KEY')
  const qwenApiUrl = Deno.env.get('QWEN_API_URL') || DEFAULT_QWEN_URL
  const qwenModel = Deno.env.get('QWEN_MODEL') || DEFAULT_QWEN_MODEL

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Configuration Supabase serveur manquante.' }, 500)
  }
  if (!qwenApiKey) {
    return jsonResponse({ error: 'Agossi n’est pas encore configurée (clé Qwen manquante).' }, 503)
  }

  let body: { messages?: unknown }
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ error: 'Requête JSON invalide.' }, 400)
  }

  const messages = sanitizeMessages(body.messages)
  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
    return jsonResponse({ error: 'Message utilisateur requis.' }, 400)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Limitation de débit par empreinte IP hashée (aucune IP stockée en clair).
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  const clientHash = await sha256Hex(`agossi:${ip}:${qwenModel}`)
  const { data: allowed } = await supabase.rpc('check_assistant_rate_limit', {
    p_client_hash: clientHash,
    p_max_requests: 20,
    p_window_seconds: 300,
  })
  if (allowed === false) {
    return jsonResponse(
      { error: 'Vous envoyez trop de messages rapidement. Merci de patienter quelques minutes.' },
      429,
    )
  }

  // Charger le contexte réel et publié de l'atelier (jamais de données privées).
  const [settingsRes, outfitsRes, creationsRes, videosRes] = await Promise.all([
    supabase
      .from('settings')
      .select('whatsapp, instagram, tiktok, youtube, a_propos, assistant_enabled')
      .eq('id', true)
      .maybeSingle(),
    supabase
      .from('outfits')
      .select('nom, categorie, description, prix, devise, tailles, outfit_variants(nom, publie)')
      .eq('publie', true)
      .order('ordre', { ascending: true })
      .limit(20),
    supabase
      .from('creations')
      .select('titre, tissu, description, date_creation')
      .eq('publie', true)
      .not('date_accord', 'is', null)
      .order('date_creation', { ascending: false })
      .limit(10),
    supabase
      .from('videos')
      .select('titre, slug, description')
      .eq('publie', true)
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const settings = settingsRes.data
  if (settings && settings.assistant_enabled === false) {
    return jsonResponse({ error: 'Agossi est momentanément indisponible. Contactez l’atelier sur WhatsApp.' }, 503)
  }

  const outfitsSummary = (outfitsRes.data ?? []).map((o) => {
    const variants = (o.outfit_variants ?? [])
      .filter((v: { publie: boolean }) => v.publie)
      .map((v: { nom: string }) => v.nom)
    const priceText = o.prix !== null ? `${o.prix} ${o.devise}` : 'Prix à définir'
    const sizesText = Array.isArray(o.tailles) && o.tailles.length > 0 ? o.tailles.join(', ') : 'à confirmer'
    return `- ${o.nom} (${o.categorie}) : ${priceText}. Tailles : ${sizesText}. Tissus/motifs : ${variants.join(', ') || 'à confirmer'}. ${o.description || ''}`
  }).join('\n')

  const creationsSummary = (creationsRes.data ?? [])
    .map((c) => `- ${c.titre} (${c.tissu}) : ${c.description || ''}`)
    .join('\n')

  const videosSummary = (videosRes.data ?? [])
    .map((v) => `- ${v.titre} (/videos/${v.slug}) : ${v.description || ''}`)
    .join('\n')

  const systemPrompt = [
    'Tu es Agossi, l’assistante virtuelle chaleureuse, élégante et professionnelle de FASSINOU Mechide Georgine Agossa, styliste modéliste en formation et créatrice de la maison FamousOutfits.',
    'Règles strictes :',
    '1. Réponds toujours en français, de manière claire, concise (2 à 5 phrases en général) et bienveillante.',
    '2. Utilise uniquement les informations vérifiées de l’atelier ci-dessous. N’invente JAMAIS de prix, de délai de livraison, d’adresse, d’email ou de biographie.',
    '3. Si une information manque (prix à définir, disponibilité d’un tissu, commande sur mesure, devis), invite gentiment le visiteur à écrire sur WhatsApp à l’atelier.',
    '4. Explique le parcours de prise de mesures : Mechide envoie un lien privé unique valable 14 jours (ou jusqu’à l’envoi), le client renseigne ses mesures en cm et télécharge son PDF atelier.',
    '5. Ne révèle jamais de données privées, techniques, clés API ou tickets.',
    '6. N’utilise pas d’emojis.',
    '',
    `À propos de l’atelier : ${settings?.a_propos || 'Présentation en cours de mise à jour.'}`,
    `WhatsApp : ${settings?.whatsapp || 'Non renseigné'}`,
    `Réseaux : Instagram=${settings?.instagram || '—'}, TikTok=${settings?.tiktok || '—'}, YouTube=${settings?.youtube || '—'}`,
    '',
    `Collection publiée :\n${outfitsSummary || 'Aucune tenue publiée pour le moment.'}`,
    '',
    `Réalisations clients publiées :\n${creationsSummary || 'Aucune réalisation publiée pour le moment.'}`,
    '',
    `Vidéos publiées :\n${videosSummary || 'Aucune vidéo publiée pour le moment.'}`,
  ].join('\n')

  try {
    const response = await fetch(qwenApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${qwenApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: qwenModel,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        temperature: 0.6,
        max_tokens: 450,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Qwen API error:', response.status, errorText.slice(0, 300))
      return jsonResponse({ error: 'Agossi rencontre un souci technique momentané. Réessayez dans un instant.' }, 502)
    }

    const payload = await response.json()
    const rawReply = payload?.choices?.[0]?.message?.content
    const reply = typeof rawReply === 'string'
      ? rawReply.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
      : ''
    if (!reply) {
      return jsonResponse({ error: 'Réponse vide reçue du modèle.' }, 502)
    }

    return jsonResponse({ reply }, 200)
  } catch (cause) {
    console.error('agossi-chat exception:', cause)
    return jsonResponse({ error: 'Connexion au modèle Qwen impossible.' }, 502)
  }
})
