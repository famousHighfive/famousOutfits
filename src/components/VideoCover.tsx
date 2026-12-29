import { Play } from 'lucide-react'
import { useState } from 'react'

/**
 * Couverture d'une vidéo : sa première image, avec un bouton lecture.
 * Tant que l'image n'est pas prête, ou si le navigateur ne sait pas la décoder, un fond clair reste visible.
 */
export default function VideoCover({
  src,
  ratioClass,
  buttonClass,
}: {
  /** Lien direct vers le fichier vidéo, ou null pour une vidéo hébergée ailleurs (YouTube, TikTok…) */
  src: string | null
  ratioClass: string
  buttonClass: string
}) {
  const [ready, setReady] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-cream ${ratioClass}`}>
      {src && (
        // #t=0.1 : demande la première image, y compris sur iPhone
        <video
          src={`${src}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          tabIndex={-1}
          aria-hidden="true"
          // videoWidth vaut 0 quand le navigateur ne lit que le son du fichier
          onLoadedData={(event) => setReady(event.currentTarget.videoWidth > 0)}
          className={`w-full h-full object-cover object-[center_25%] transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      <span className={`absolute inset-0 grid place-items-center pointer-events-none ${ready ? 'bg-black/15' : ''}`}>
        <span className={`rounded-full bg-[#FBF6F1]/95 text-[#A11D55] grid place-items-center shadow-lg group-hover:scale-110 transition-transform ${buttonClass}`}>
          <Play size={20} fill="currentColor" className="ml-0.5" />
        </span>
      </span>
    </div>
  )
}
