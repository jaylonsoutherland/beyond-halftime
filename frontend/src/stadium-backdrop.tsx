import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

export function StadiumBackdrop() {
  const video = useRef<HTMLVideoElement>(null)
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const changed = (event: MediaQueryListEvent) => setReduceMotion(event.matches)
    preference.addEventListener('change', changed)
    return () => preference.removeEventListener('change', changed)
  }, [])

  async function togglePlayback() {
    const background = video.current
    if (!background) return
    if (!background.paused) {
      background.pause()
      return
    }
    try { await background.play() }
    catch { setFailed(true) }
  }

  return <>
    {/* The CSS background supplies the credited still when the decorative video is unavailable. */}
    <div className="hero-background" aria-hidden="true">
      {!reduceMotion && !failed && <video ref={video}
        src="/sonic-boom-stadium-loop.webm" poster="/sonic-boom.jpg"
        autoPlay loop muted playsInline
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />}
    </div>
    <div className="hero-backdrop-tools">
      <a href="https://commons.wikimedia.org/wiki/File:Sonic_Boom_of_the_South.jpg" target="_blank" rel="noreferrer">
        2C2K Photography · CC BY 2.0
      </a>
      {!reduceMotion && !failed && <button type="button" onClick={togglePlayback} aria-label={playing ? 'Pause background video' : 'Play background video'}>
        {playing ? <Pause size={16}/> : <Play size={16}/>}
      </button>}
    </div>
  </>
}

