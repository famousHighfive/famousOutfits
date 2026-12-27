import { lazy, Suspense, useEffect, useRef } from 'react'
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import Layout from './components/Layout'
import { trackVisit } from './lib/store'
import Home from './pages/Home'

const Collection = lazy(() => import('./pages/Collection'))
const OutfitDetail = lazy(() => import('./pages/Collection').then((m) => ({ default: m.OutfitDetail })))
const RealisationsList = lazy(() => import('./pages/Realisations').then((m) => ({ default: m.RealisationsList })))
const RealisationDetail = lazy(() => import('./pages/Realisations').then((m) => ({ default: m.RealisationDetail })))
const VideosList = lazy(() => import('./pages/Videos').then((m) => ({ default: m.VideosList })))
const VideoDetail = lazy(() => import('./pages/Videos').then((m) => ({ default: m.VideoDetail })))
const About = lazy(() => import('./pages/About'))
const Measure = lazy(() => import('./pages/Measure'))
const Admin = lazy(() => import('./pages/Admin'))
const SuperAdmin = lazy(() => import('./pages/SuperAdmin'))
const NotFound = lazy(() => import('./pages/NotFound'))

const SCROLL_PREFIX = 'fo_scroll:'
const LIST_PATHS = new Set(['/collection', '/realisations', '/videos'])

function ScrollAndTracking() {
  const { pathname } = useLocation()
  const navType = useNavigationType()
  const prevPathRef = useRef<string | null>(null)

  // Sauvegarder la position de scroll de la page liste courante en continu
  useEffect(() => {
    if (!LIST_PATHS.has(pathname)) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        try {
          sessionStorage.setItem(SCROLL_PREFIX + pathname, String(window.scrollY))
        } catch { /* ignore */ }
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [pathname])

  // Restaurer la position quand on revient sur une liste (retour navigateur ou lien Retour), sinon remonter en haut
  useEffect(() => {
    trackVisit(pathname)

    const prevPath = prevPathRef.current
    prevPathRef.current = pathname

    const comingFromDetail =
      prevPath !== null &&
      LIST_PATHS.has(pathname) &&
      prevPath.startsWith(pathname + '/')

    if (LIST_PATHS.has(pathname) && (navType === 'POP' || comingFromDetail)) {
      let savedY = 0
      try {
        savedY = Number(sessionStorage.getItem(SCROLL_PREFIX + pathname) ?? '0')
      } catch {
        savedY = 0
      }
      if (Number.isFinite(savedY) && savedY > 0) {
        // Attendre que les cartes/données asynchrones soient rendues avant de scroller
        const attempts = [60, 220, 480]
        const timers = attempts.map((delay) =>
          window.setTimeout(() => {
            window.scrollTo({ top: savedY, behavior: 'auto' })
          }, delay),
        )
        return () => timers.forEach((t) => window.clearTimeout(t))
      }
    }

    window.scrollTo(0, 0)
  }, [pathname, navType])

  return null
}

function PageLoader() {
  return (
    <div className="min-h-[60vh] grid place-items-center" role="status" aria-label="Chargement">
      <span className="w-9 h-9 rounded-full border-2 border-rose border-t-terracotta animate-spin" />
    </div>
  )
}

export default function App() {
  return (
    <>
      <ScrollAndTracking />
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/collection" element={<Collection />} />
            <Route path="/collection/:id" element={<OutfitDetail />} />
            <Route path="/realisations" element={<RealisationsList />} />
            <Route path="/realisations/:id" element={<RealisationDetail />} />
            <Route path="/videos" element={<VideosList />} />
            <Route path="/videos/:slug" element={<VideoDetail />} />
            <Route path="/a-propos" element={<About />} />
            <Route path="/mesure/:token" element={<Measure />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/super-admin" element={<SuperAdmin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </>
  )
}
