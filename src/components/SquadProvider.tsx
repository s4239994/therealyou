import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { joinByCode, niceError, useAuth, useLobby, type Invite, type LobbyPerson, type Room } from '@/lib/squad'
import { useStore } from '@/lib/store'

type SquadCtx = ReturnType<typeof useAuth> & {
  people: LobbyPerson[]
  invite: (to: string, room: Room) => void
}

const Ctx = createContext<SquadCtx | null>(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useSquad() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSquad outside SquadProvider')
  return c
}

/** Auth, profile and the online lobby, shared app-wide. Shows incoming squad invites as toasts. */
export default function SquadProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const active = useStore((s) => s.active)
  const status = useMemo(
    () => ({
      studying: active ? active.plan.subject || 'Locked in' : null,
      ends_at: active && !active.pausedAt ? new Date(active.endsAt).toISOString() : null,
    }),
    [active],
  )
  const lobby = useLobby(auth.profile, status)
  const value = useMemo(() => ({ ...auth, people: lobby.people, invite: lobby.invite }), [auth, lobby.people, lobby.invite])

  return (
    <Ctx.Provider value={value}>
      {children}
      {lobby.invites.length > 0 && !active && <InviteToasts invites={lobby.invites} dismiss={lobby.dismiss} />}
    </Ctx.Provider>
  )
}

function InviteToasts({ invites, dismiss }: { invites: Invite[]; dismiss: (code: string) => void }) {
  const navigate = useNavigate()
  return createPortal(
    <div className="fixed inset-x-4 bottom-4 z-[95] mx-auto flex max-w-md flex-col gap-2">
      {invites.slice(-3).map((i) => (
        <div key={i.code} className="glass slam flex items-center gap-3 p-4 shadow-[0_0_40px_var(--glow)]" style={{ animationDuration: '.4s', background: 'var(--bg)' }}>
          <div className="min-w-0 flex-1 text-sm">
            <b className="text-accent">@{i.from}</b> wants you in <b>{i.room}</b>
          </div>
          <button
            className="btn btn-primary px-3 py-1.5 text-sm"
            onClick={async () => {
              try {
                const id = await joinByCode(i.code)
                dismiss(i.code)
                navigate(`/squad/${id}`)
              } catch (e) {
                alert(niceError(e))
              }
            }}
          >
            Join
          </button>
          <button className="text-muted hover:text-text" aria-label="Dismiss" onClick={() => dismiss(i.code)}>
            ✕
          </button>
        </div>
      ))}
    </div>,
    document.body,
  )
}
