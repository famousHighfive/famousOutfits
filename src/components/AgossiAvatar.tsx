import { useState } from 'react'
import { theme } from '../theme'

/** Avatar d'Agossi (teint café, cheveux touffus) avec repli monogramme élégant si le fichier est absent. */
export default function AgossiAvatar({ size = 40, className = '' }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span
        style={{ width: size, height: size, fontSize: Math.round(size * 0.44) }}
        className={`rounded-full bg-[#6E4532] text-[#FFF5EE] font-display font-bold inline-grid place-items-center shrink-0 ring-2 ring-rose/70 ${className}`}
        aria-hidden="true"
      >
        A
      </span>
    )
  }

  return (
    <img
      src={theme.brand.assistantAvatar}
      alt="Agossi, assistante virtuelle de Mechide"
      width={size}
      height={size}
      decoding="async"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`rounded-full object-cover object-top shrink-0 ring-2 ring-rose/80 bg-[#6E4532] ${className}`}
    />
  )
}
