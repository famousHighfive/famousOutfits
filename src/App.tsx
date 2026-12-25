import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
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
const NotFound = lazy(() => import('./pages/NotFound'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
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
      <ScrollToTop />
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
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </>
  )
}
