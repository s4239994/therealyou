import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Home from '@/pages/Home'

const Setup = lazy(() => import('@/pages/Setup'))
const WalkIn = lazy(() => import('@/pages/WalkIn'))
const Session = lazy(() => import('@/pages/Session'))
const Reward = lazy(() => import('@/pages/Reward'))
const Hype = lazy(() => import('@/pages/Hype'))

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/walkin" element={<WalkIn />} />
          <Route path="/session" element={<Session />} />
          <Route path="/reward" element={<Reward />} />
          <Route path="/hype" element={<Hype />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  )
}
