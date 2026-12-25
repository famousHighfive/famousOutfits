import { supabase } from './supabase'

const MAX_DIMENSION = 1600

/** Compresse une image avant de la conserver ou de l'envoyer au stockage. */
async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choisissez un fichier image.')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Cette image ne peut pas être lue.'))
      image.src = url
    })
    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('La compression image est indisponible.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * En démo, renvoie une image WebP compressée dans localStorage.
 * Avec Supabase configuré, envoie le fichier dans le bucket public `outfits`.
 */
export async function uploadOutfitImage(file: File): Promise<string> {
  const compressed = await compressImage(file)
  if (!supabase) return compressed
  const response = await fetch(compressed)
  const blob = await response.blob()
  const path = `outfits/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage.from('outfits').upload(path, blob, { contentType: 'image/webp', upsert: false })
  if (error) throw new Error(`Envoi Supabase impossible : ${error.message}`)
  return supabase.storage.from('outfits').getPublicUrl(path).data.publicUrl
}
