export function getVideoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '')
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/').filter(Boolean).pop()
        return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null
      }
      const id = parsed.searchParams.get('v') || (parsed.pathname.startsWith('/shorts/') ? parsed.pathname.split('/').filter(Boolean).pop() : null)
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null
    }
    if (host === 'tiktok.com') {
      const match = parsed.pathname.match(/\/video\/(\d+)/)
      return match ? `https://www.tiktok.com/embed/v2/${match[1]}` : null
    }
    if (host === 'instagram.com') {
      const match = parsed.pathname.match(/\/(p|reel)\/([^/]+)/)
      return match ? `https://www.instagram.com/${match[1]}/${match[2]}/embed` : null
    }
  } catch { /* URL invalide : le lien direct reste proposé */ }
  return null
}

export function videoProvider(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    if (host.includes('youtube') || host === 'youtu.be') return 'YouTube'
    if (host.includes('tiktok')) return 'TikTok'
    if (host.includes('instagram')) return 'Instagram'
  } catch { /* URL invalide */ }
  return 'la plateforme vidéo'
}
