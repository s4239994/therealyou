import { createPortal } from 'react-dom'

export function Avatar({ name, live = false, size = 40 }: { name: string; live?: boolean; size?: number }) {
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
  return (
    <span
      className={`relative grid shrink-0 place-items-center rounded-full font-black text-white ${live ? 'pulse-ring' : ''}`}
      style={{ width: size, height: size, background: `linear-gradient(135deg, hsl(${hue} 80% 55%), hsl(${(hue + 60) % 360} 70% 40%))`, fontSize: size * 0.4 }}
    >
      {name[0]?.toUpperCase()}
    </span>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="glass slam max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6 sm:p-8" style={{ animationDuration: '.35s', background: 'var(--bg)' }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="display text-4xl">{title}</h2>
          <button onClick={onClose} className="btn px-3 py-1.5 text-sm" aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
