import { useEffect, useMemo, useRef, useState } from 'react'
import { niceError, reportMessage, type Member, type Message, type Room } from '@/lib/squad'
import { setState, useStore } from '@/lib/store'

/** Chat panel with the live "texts left this hour" meter. Used in the room page and the session drawer. */
export default function RoomChat({
  room,
  members,
  messages,
  left,
  me,
  send,
  remove,
  height = 'h-[52dvh]',
}: {
  room: Room
  members: Member[]
  messages: Message[]
  left: number | null
  me: string
  send: (body: string) => Promise<void>
  remove: (id: number) => Promise<void>
  height?: string
}) {
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState<number | null>(null)
  const blocked = useStore((s) => s.blocked)
  const end = useRef<HTMLDivElement>(null)

  const names = useMemo(() => new Map(members.map((m) => [m.user_id, m.profile?.username ?? 'someone'])), [members])
  const visible = messages.filter((m) => !blocked.includes(m.user_id))

  useEffect(() => {
    const box = end.current
    if (box) box.scrollTop = box.scrollHeight
  }, [visible.length])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body || busy) return
    setBusy(true)
    setErr('')
    try {
      await send(body)
      setText('')
    } catch (x) {
      setErr(niceError(x))
    } finally {
      setBusy(false)
    }
  }

  const limited = left !== null
  const out = limited && left <= 0

  return (
    <div className="flex flex-col gap-3">
      {limited && (
        <div className="flex items-center gap-3 text-xs font-bold tracking-widest uppercase">
          <span className="text-muted">Session mode</span>
          <div className="flex gap-1">
            {Array.from({ length: room.msg_limit }, (_, i) => (
              <span key={i} className="h-2 w-4 rounded-full transition" style={{ background: i < (left ?? 0) ? 'var(--accent)' : 'var(--line)', boxShadow: i < (left ?? 0) ? '0 0 8px var(--glow)' : 'none' }} />
            ))}
          </div>
          <span className={out ? 'text-accent' : 'text-text'}>{left} left this hour</span>
        </div>
      )}

      <div ref={end} className={`glass ${height} space-y-3 overflow-y-auto p-4`}>
        {visible.length === 0 && <p className="py-10 text-center text-sm text-muted">No messages yet. Say what you're working on.</p>}
        {visible.map((m) => {
          const mine = m.user_id === me
          return (
            <div key={m.id} className={`group flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              <div className="mb-0.5 flex items-center gap-2 text-[11px] text-muted">
                {!mine && <b className="text-text">@{names.get(m.user_id) ?? 'someone'}</b>}
                <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <button className="opacity-0 transition group-hover:opacity-100 focus:opacity-100" onClick={() => setMenu(menu === m.id ? null : m.id)} aria-label="Message options">
                  ⋯
                </button>
              </div>
              <p className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm break-words ${mine ? 'bg-accent text-white' : 'bg-surface-2'}`}>{m.body}</p>
              {menu === m.id && (
                <div className="mt-1 flex gap-2 text-xs">
                  {mine ? (
                    <button className="text-muted hover:text-accent" onClick={() => (remove(m.id), setMenu(null))}>
                      Delete
                    </button>
                  ) : (
                    <>
                      <button
                        className="text-muted hover:text-accent"
                        onClick={async () => {
                          const reason = prompt('What is wrong with this message?') ?? ''
                          if (!reason) return
                          await reportMessage(m, reason.slice(0, 300), me).catch(() => {})
                          setMenu(null)
                          alert('Reported. Thanks for keeping the squad safe.')
                        }}
                      >
                        Report
                      </button>
                      <button
                        className="text-muted hover:text-accent"
                        onClick={() => {
                          setState((s) => ({ blocked: [...new Set([...s.blocked, m.user_id])] }))
                          setMenu(null)
                        }}
                      >
                        Block @{names.get(m.user_id)}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input
          className="field"
          value={text}
          maxLength={500}
          disabled={out}
          onChange={(e) => (setText(e.target.value), setErr(''))}
          placeholder={out ? 'Texts used up. Lock back in. 🔒' : limited ? 'Make it count…' : 'Message the squad'}
        />
        <button className="btn btn-primary shrink-0" disabled={busy || out || !text.trim()}>
          Send
        </button>
      </form>
      {err && <p className="text-sm text-accent">{err}</p>}
    </div>
  )
}
