import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Shell from '@/components/Shell'
import { useSquad } from '@/components/SquadProvider'
import { joinByCode, niceError } from '@/lib/squad'

/** Landing spot for invite links: #/join/<code>. */
export default function Join() {
  const { code } = useParams()
  const navigate = useNavigate()
  const { user, profile, loading } = useSquad()
  const [err, setErr] = useState('')

  useEffect(() => {
    if (loading || !code) return
    if (!user || !profile) {
      sessionStorage.setItem('therealyou:pending-invite', code)
      navigate('/squad', { replace: true })
      return
    }
    joinByCode(code)
      .then((id) => navigate(`/squad/${id}`, { replace: true }))
      .catch((e) => setErr(niceError(e)))
  }, [code, user, profile, loading, navigate])

  return (
    <Shell>
      <section className="mx-auto max-w-xl px-4 py-24 text-center">
        {err ? (
          <>
            <p className="display mb-4 text-4xl">{err}</p>
            <Link to="/squad" className="btn">
              Go to Squad
            </Link>
          </>
        ) : (
          <p className="display animate-pulse text-4xl">Joining squad…</p>
        )}
      </section>
    </Shell>
  )
}
