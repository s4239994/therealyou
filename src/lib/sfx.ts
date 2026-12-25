// Cinematic hits synthesized with Web Audio: no files to download, works offline.

let ctx: AudioContext | null = null

function audio(): AudioContext {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Call inside a tap/click so mobile browsers allow sound for the rest of the page. */
export function unlockAudio() {
  try {
    audio()
  } catch {
    /* no Web Audio: hits stay silent, nothing else breaks */
  }
}

/** A trailer-style "BOOM": sub-bass drop plus a short burst of filtered noise. */
export function impact(strength = 1) {
  let c: AudioContext
  try {
    c = audio()
  } catch {
    return
  }
  const t = c.currentTime

  const sub = c.createOscillator()
  const subGain = c.createGain()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(120, t)
  sub.frequency.exponentialRampToValueAtTime(30, t + 0.7)
  subGain.gain.setValueAtTime(0.0001, t)
  subGain.gain.exponentialRampToValueAtTime(0.9 * strength, t + 0.012)
  subGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
  sub.connect(subGain).connect(c.destination)
  sub.start(t)
  sub.stop(t + 1.4)

  const len = Math.floor(c.sampleRate * 0.45)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  const noise = c.createBufferSource()
  noise.buffer = buf
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(2200, t)
  lp.frequency.exponentialRampToValueAtTime(300, t + 0.4)
  const noiseGain = c.createGain()
  noiseGain.gain.value = 0.4 * strength
  noise.connect(lp).connect(noiseGain).connect(c.destination)
  noise.start(t)
}
