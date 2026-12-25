const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,20}$/
const INSTAGRAM_ID_RE = /^[A-Za-z0-9_-]{5,32}$/
const TIKTOK_ID_RE = /^\d{8,25}$/

export function getVideoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      let id: string | null = null
      if (parsed.pathname.startsWith('/embed/')) {
        id = parsed.pathname.split('/').filter(Boolean)[1] ?? null
      } else if (parsed.pathname.startsWith('/shorts/')) {
        id = parsed.pathname.split('/').filter(Boolean)[1] ?? null
      } else {
        id = parsed.searchParams.get('v')
      }
      return id && YOUTUBE_ID_RE.test(id)
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`
        : null
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] ?? null
      return id && YOUTUBE_ID_RE.test(id)
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`
        : null
    }

    if (host === 'tiktok.com' || host === 'm.tiktok.com') {
      const match = parsed.pathname.match(/\/video\/(\d+)/)
      const id = match?.[1] ?? null
      return id && TIKTOK_ID_RE.test(id)
        ? `https://www.tiktok.com/embed/v2/${encodeURIComponent(id)}`
        : null
    }

    if (host === 'instagram.com' || host === 'm.instagram.com') {
      const match = parsed.pathname.match(/\/(p|reel)\/([^/?#]+)/)
      const kind = match?.[1]
      const id = match?.[2] ?? null
      return kind && id && INSTAGRAM_ID_RE.test(id)
        ? `https://www.instagram.com/${kind}/${encodeURIComponent(id)}/embed`
        : null
    }
  } catch {
    return null
  }
  return null
}

export function isDirectVideoUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(parsed.pathname)
  } catch {
    return false
  }
}

export function videoProvider(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
      return 'YouTube'
    }
    if (host === 'tiktok.com' || host === 'm.tiktok.com' || host === 'vm.tiktok.com') {
      return 'TikTok'
    }
    if (host === 'instagram.com' || host === 'm.instagram.com') {
      return 'Instagram'
    }
  } catch { /* URL invalide */ }
  return 'la plateforme vidéo'
}
