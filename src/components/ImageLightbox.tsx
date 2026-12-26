import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useState } from 'react'

export interface LightboxImage {
  src: string
  caption?: string
}

export default function ImageLightbox({
  images,
  initialIndex = 0,
  onClose,
}: {
  images: LightboxImage[]
  initialIndex?: number
  onClose: () => void
}) {
  const [index, setIndex] = useState(initialIndex)
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') { setZoomed(false); setIndex((i) => (i + 1) % images.length) }
      if (event.key === 'ArrowLeft') { setZoomed(false); setIndex((i) => (i - 1 + images.length) % images.length) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [images.length, onClose])

  const current = images[index]
  if (!current) return null

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/92 backdrop-blur-xs flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Aperçu zoomé de l’image"
      onClick={onClose}
    >
      <div className="flex items-center justify-between p-3 sm:p-4 text-white shrink-0" onClick={(e) => e.stopPropagation()}>
        <span className="text-xs font-semibold text-white/80">
          {index + 1} / {images.length}
          {current.caption ? ` · ${current.caption}` : ''}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? 'Dézoomer' : 'Zoomer'}
            className="w-11 h-11 rounded-full grid place-items-center hover:bg-white/15 cursor-pointer"
          >
            {zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’aperçu"
            className="w-11 h-11 rounded-full grid place-items-center hover:bg-white/15 cursor-pointer"
          >
            <X size={22} />
          </button>
        </div>
      </div>

      <div
        className="relative flex-1 flex items-center justify-center overflow-auto p-3"
        onClick={(e) => {
          e.stopPropagation()
          setZoomed((z) => !z)
        }}
      >
        <img
          src={current.src}
          alt={current.caption || 'Aperçu'}
          className={`max-h-[82vh] rounded-xl select-none transition-transform duration-300 ${
            zoomed ? 'scale-175 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
          }`}
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setZoomed(false); setIndex((i) => (i - 1 + images.length) % images.length) }}
              aria-label="Image précédente"
              className="fixed left-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white grid place-items-center cursor-pointer"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setZoomed(false); setIndex((i) => (i + 1) % images.length) }}
              aria-label="Image suivante"
              className="fixed right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white grid place-items-center cursor-pointer"
            >
              <ChevronRight size={24} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
