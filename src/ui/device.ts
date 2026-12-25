import { useEffect } from 'react'

let audio: AudioContext | undefined
/** iPhone only allows sound after a tap, so this is called from the start button. */
export function unlockSound() {
  try { audio ??= new AudioContext(); void audio.resume() } catch { /* No sound is fine. */ }
}
export function beep(times = 2) {
  if (!audio || audio.state !== 'running') return
  for (let i = 0; i < times; i++) {
    const [o, g, t] = [audio.createOscillator(), audio.createGain(), audio.currentTime + i * 0.22]
    o.frequency.value = 880
    g.gain.setValueAtTime(0.25, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    o.connect(g).connect(audio.destination)
    o.start(t)
    o.stop(t + 0.2)
  }
}

/** Keeps the screen on while a workout is open, where the phone allows it. */
export function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let gone = false
    const ask = () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      navigator.wakeLock.request('screen').then(l => { if (gone) void l.release(); else lock = l }, () => {})
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { gone = true; document.removeEventListener('visibilitychange', ask); void lock?.release() }
  }, [])
}
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const isIphone = () => /iPhone|iPad/.test(navigator.userAgent)
