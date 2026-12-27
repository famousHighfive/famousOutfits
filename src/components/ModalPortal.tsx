import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Monte un modal / lightbox / tiroir directement dans document.body
 * et bloque le défilement de la page en arrière-plan (mobile-first, 100dvh).
 */
export default function ModalPortal({
  children,
  lockScroll = true,
}: {
  children: ReactNode
  lockScroll?: boolean
}) {
  useEffect(() => {
    if (!lockScroll) return
    const prevOverflow = document.body.style.overflow
    const prevOverscroll = document.body.style.overscrollBehavior
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.style.overscrollBehavior = prevOverscroll
    }
  }, [lockScroll])

  return createPortal(children, document.body)
}
