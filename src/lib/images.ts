import { requireSupabase } from './supabase'

const MAX_DIMENSION = 1600
const WEBP_QUALITY = 0.80

async function compressToWebpBlob(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choisissez un fichier image (JPEG, PNG ou WebP).')
  }
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Cette image ne peut pas être lue.'))
      image.src = objectUrl
    })
    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Compression image indisponible sur ce navigateur.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY),
    )
    if (!blob) throw new Error('Conversion WebP impossible.')
    return blob
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** Extrait le chemin relatif dans le bucket public `outfits` à partir d'une URL publique. */
export function extractOutfitStoragePath(publicUrl: string): string | null {
  const marker = '/storage/v1/object/public/outfits/'
  const index = publicUrl.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(publicUrl.slice(index + marker.length).split('?')[0])
}

/** Upload d'une image publique (collection, variante ou couverture vidéo) dans `outfits`. */
export async function uploadOutfitImage(file: File): Promise<string> {
  const client = requireSupabase()
  const blob = await compressToWebpBlob(file)
  const path = `${crypto.randomUUID()}.webp`
  const { error } = await client.storage.from('outfits').upload(path, blob, {
    contentType: 'image/webp',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(`Envoi image impossible : ${error.message}`)
  return client.storage.from('outfits').getPublicUrl(path).data.publicUrl
}

const MAX_VIDEO_BYTES = 20 * 1024 * 1024
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime'])

/** Upload d'une courte vidéo de tenue (MP4/WebM/MOV, max 20 Mo) dans `outfits`. */
export async function uploadOutfitVideo(file: File): Promise<string> {
  if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
    throw new Error('Format vidéo non supporté. Utilisez MP4, WebM ou MOV.')
  }
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error('Vidéo trop lourde (20 Mo max). Préférez un lien YouTube, TikTok ou Instagram.')
  }
  const client = requireSupabase()
  const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4'
  const path = `videos/${crypto.randomUUID()}.${ext}`
  const { error } = await client.storage.from('outfits').upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(`Envoi vidéo impossible : ${error.message}`)
  return client.storage.from('outfits').getPublicUrl(path).data.publicUrl
}

/** Upload d'une photo client dans le bucket PRIVÉ `realisation-photos/{creationId}/{uuid}.webp`. */
export async function uploadCreationPhoto(creationId: string, file: File): Promise<string> {
  const client = requireSupabase()
  const blob = await compressToWebpBlob(file)
  const path = `${creationId}/${crypto.randomUUID()}.webp`
  const { error } = await client.storage.from('realisation-photos').upload(path, blob, {
    contentType: 'image/webp',
    cacheControl: '3600',
    upsert: false,
  })
  if (error) {
    throw new Error(
      `Envoi photo refusé (${error.message}). Vérifiez que la date d’accord client est bien enregistrée.`,
    )
  }
  return path
}

export async function removeStorageFile(bucket: 'outfits' | 'realisation-photos', path: string | null | undefined) {
  if (!path) return
  try {
    const client = requireSupabase()
    await client.storage.from(bucket).remove([path])
  } catch {
    // Suppression best-effort pour ne pas bloquer l'interface admin.
  }
}

export async function signCreationPhotos(paths: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter(Boolean)))
  if (unique.length === 0) return {}
  const client = requireSupabase()
  const { data, error } = await client.storage
    .from('realisation-photos')
    .createSignedUrls(unique, 3600)
  if (error || !data) return {}
  const map: Record<string, string> = {}
  for (const item of data) {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl
  }
  return map
}
