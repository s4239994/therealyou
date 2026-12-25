import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from '@/components/ErrorBoundary'
import MiniPlayer from '@/components/MiniPlayer'
import SquadProvider from '@/components/SquadProvider'
import Home from '@/pages/Home'

const Setup = lazy(() => import('@/pages/Setup'))
const WalkIn = lazy(() => import('@/pages/WalkIn'))
const Session = lazy(() => import('@/pages/Session'))
const Reward = lazy(() => import('@/pages/Reward'))
const Hype = lazy(() => import('@/pages/Hype'))
const Squad = lazy(() => import('@/pages/Squad'))
const Room = lazy(() => import('@/pages/Room'))
const Join = lazy(() => import('@/pages/Join'))
const Phone = lazy(() => import('@/pages/Phone'))

export default function App() {
  return (
    <ErrorBoundary>
    <HashRouter>
      <SquadProvider>
        <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/setup" element={<Setup />} />
            <Route path="/walkin" element={<WalkIn />} />
            <Route path="/session" element={<Session />} />
            <Route path="/reward" element={<Reward />} />
            <Route path="/hype" element={<Hype />} />
            <Route path="/squad" element={<Squad />} />
            <Route path="/squad/:id" element={<Room />} />
            <Route path="/join/:code" element={<Join />} />
            <Route path="/phone" element={<Phone />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <MiniPlayer />
      </SquadProvider>
    </HashRouter>
    </ErrorBoundary>
  )
}
