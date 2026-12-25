import { useEffect } from 'react'

export function usePageMeta(title: string, options?: { description?: string; noindex?: boolean }) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title

    let robotsMeta: Element | null = null
    let createdRobots = false
    let previousRobots: string | null = null

    if (options?.noindex) {
      robotsMeta = document.querySelector('meta[name="robots"]')
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta')
        robotsMeta.setAttribute('name', 'robots')
        document.head.appendChild(robotsMeta)
        createdRobots = true
      }
      previousRobots = robotsMeta.getAttribute('content')
      robotsMeta.setAttribute('content', 'noindex, nofollow')
    }

    const descMeta = document.querySelector('meta[name="description"]')
    const previousDesc = descMeta?.getAttribute('content') ?? null
    if (options?.description && descMeta) {
      descMeta.setAttribute('content', options.description)
    }

    return () => {
      document.title = previousTitle
      if (options?.noindex && robotsMeta) {
        if (createdRobots) robotsMeta.remove()
        else if (previousRobots !== null) robotsMeta.setAttribute('content', previousRobots)
      }
      if (options?.description && descMeta && previousDesc !== null) {
        descMeta.setAttribute('content', previousDesc)
      }
    }
  }, [title, options?.description, options?.noindex])
}
