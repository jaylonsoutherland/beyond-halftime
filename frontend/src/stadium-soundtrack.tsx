import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, AudioLines, ChevronDown, ChevronUp, ListMusic, Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { radioTracks, watchRecording } from './radio-tracks'
import { loadYouTubePlayer, type YouTubePlayer } from './youtube-player'

const radioSelection = 'bh:radio-track'
export function playRadioTrack(index:number) {
  window.dispatchEvent(new CustomEvent<number>(radioSelection,{detail:index}))
}

const time = (seconds:number) => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')

export function StadiumSoundtrack() {
  const {pathname} = useLocation()
  const [open,setOpen] = useState(false)
  const [collapsed,setCollapsed] = useState(false)
  const [index,setIndex] = useState(0)
  // The embed starts on this track. Subsequent tracks can use the existing player.
  const [embedIndex,setEmbedIndex] = useState(0)
  const [ready,setReady] = useState(false)
  const [playing,setPlaying] = useState(false)
  const [failed,setFailed] = useState(false)
  const [progress,setProgress] = useState({elapsed:0,total:0})
  const [volume,setVolume] = useState(70)
  const volumeRef = useRef(70)
  const activeTrack = useRef(0)
  const player = useRef<YouTubePlayer|null>(null)
  const playerMount = useRef<HTMLDivElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const track = radioTracks[index]

  function choose(next:number) {
    if (open && !ready && next===index) return
    activeTrack.current = next
    setIndex(next)
    setFailed(false)
    setProgress({elapsed:0,total:0})
    if (open && ready && player.current) {
      player.current.loadVideoById(radioTracks[next].id)
    } else {
      setEmbedIndex(next)
      setOpen(true)
    }
  }

  function close(returnFocus = true) {
    setOpen(false)
    if (returnFocus) launcher.current?.focus({preventScroll:true})
  }

  useEffect(()=>{
    const launch = (event:Event) => {
      const next = (event as CustomEvent<number>).detail
      if (Number.isInteger(next) && radioTracks[next]) choose(next)
    }
    window.addEventListener(radioSelection,launch)
    return ()=>window.removeEventListener(radioSelection,launch)
  },[open,ready])

  useEffect(()=>{
    if (!open) return
    panel.current?.focus({preventScroll:true})
    const hide = () => {if (document.hidden) close(false)}
    const replay = () => close(false)
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('bh:replay-play',replay)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('bh:replay-play',replay)
    }
  },[open])

  useEffect(()=>{
    const host = playerMount.current
    if (!open || !host) return
    let active = true
    let instance:YouTubePlayer|undefined
    const frame = document.createElement('iframe')
    const recording = radioTracks[embedIndex]
    frame.title = recording.title+' performed by '+recording.band
    frame.src = 'https://www.youtube-nocookie.com/embed/'+recording.id+'?'+new URLSearchParams({
      autoplay:'1', playsinline:'1', enablejsapi:'1', origin:window.location.origin,
    })
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.allowFullscreen = true
    host.append(frame)
    // The iframe can still offer native controls if the remote API never becomes ready.
    const readyDeadline = window.setTimeout(()=>setFailed(true),12000)

    const sync = () => {
      const current = player.current
      if (!current) return
      const elapsed = current.getCurrentTime()
      const total = current.getDuration()
      const level = current.isMuted() ? 0 : current.getVolume()
      if (Number.isFinite(elapsed) && Number.isFinite(total)) setProgress({elapsed,total})
      if (Number.isFinite(level)) setVolume(level)
    }

    loadYouTubePlayer().then(api=>{
      if (!active) return
      instance = new api.Player(frame,{events:{
        onReady:({target})=>{
          if (!active) return
          window.clearTimeout(readyDeadline)
          player.current = target
          setFailed(false)
          target.setVolume(volumeRef.current)
          setReady(true)
          sync()
        },
        onStateChange:({data})=>{
          if (!active) return
          setPlaying(data===1)
          // YouTube reports 0 when playback ends.
          if (data===0 && player.current) {
            const following = (activeTrack.current+1)%radioTracks.length
            activeTrack.current = following
            setIndex(following)
            setProgress({elapsed:0,total:0})
            player.current.loadVideoById(radioTracks[following].id)
            return
          }
          sync()
        },
        onError:()=>{if (active) {setFailed(true);setPlaying(false)}},
      }})
    }).catch(()=>{if (active) setFailed(true)})
    const interval = window.setInterval(sync,500)
    return ()=>{
      active = false
      clearInterval(interval)
      window.clearTimeout(readyDeadline)
      player.current = null
      instance?.destroy()
      frame.remove()
      setReady(false)
      setPlaying(false)
    }
  },[open,embedIndex])

  function setLevel(level:number) {
    setVolume(level)
    volumeRef.current = level
    player.current?.unMute()
    player.current?.setVolume(level)
  }

  return <>
    <div className={'radio-launch '+(pathname==='/' ? 'radio-launch-home' : 'radio-launch-float')}>
      <div className={pathname==='/' ? 'shell radio-launch-inner' : undefined}>
        {pathname==='/' && <><span className="radio-icon"><AudioLines size={19} aria-hidden="true"/></span>
          <div className="radio-launch-copy"><strong>Beyond Halftime Radio</strong><span>{track.title} · {track.band}</span></div></>}
        <button type="button" ref={launcher} className="button radio-launch-button"
          aria-expanded={open} aria-controls={open?'halftime-radio':undefined}
          onClick={()=>open ? close() : choose(index)}>
          {open ? <X size={15} aria-hidden="true"/> : <Play size={15} aria-hidden="true"/>}
          {open ? 'Close radio' : 'Open radio'}
        </button>
      </div>
    </div>
    {open && <aside className={'radio-panel'+(collapsed?' radio-compact':'')} id="halftime-radio" aria-labelledby="radio-track-title"
      tabIndex={-1} ref={panel} onKeyDown={event=>{if (event.key==='Escape') close()}}>
      <header className="radio-header">
        <div><span className="radio-label">Beyond Halftime Radio</span><h2 id="radio-track-title">{track.title}</h2>
          <p>{track.school} · {track.band}</p></div>
        <div className="radio-heading-actions">
          <button className="icon-button" type="button" aria-label={collapsed?'Expand player':'Collapse player'}
            aria-expanded={!collapsed} onClick={()=>setCollapsed(value=>!value)}>
            {collapsed ? <ChevronUp size={19}/> : <ChevronDown size={19}/>}
          </button>
          <button className="icon-button" type="button" aria-label="Close player" onClick={()=>close()}><X size={20}/></button>
        </div>
      </header>
      <div className="radio-body">
        <div className="radio-media">
          <div className="radio-embed" ref={playerMount}/>
          <div className="radio-controls">
            <div className="radio-transport">
              <button className="icon-button" type="button" aria-label="Previous track"
                onClick={()=>choose((index+radioTracks.length-1)%radioTracks.length)}><SkipBack size={17}/></button>
              <button className="icon-button radio-play" type="button" aria-label={playing?'Pause track':'Play track'} disabled={!ready||failed}
                onClick={()=>playing ? player.current?.pauseVideo() : player.current?.playVideo()}>
                {playing ? <Pause size={18}/> : <Play size={18}/>}
              </button>
              <button className="icon-button" type="button" aria-label="Next track"
                onClick={()=>choose((index+1)%radioTracks.length)}><SkipForward size={17}/></button>
            </div>
            <label className="radio-volume"><Volume2 size={17} aria-hidden="true"/><span className="sr-only">Volume</span>
              <input type="range" min="0" max="100" step="1" value={volume} disabled={!ready||failed}
                onChange={event=>setLevel(Number(event.target.value))}/>
            </label>
          </div>
          <label className="radio-progress"><span>{time(progress.elapsed)}</span><span className="sr-only">Playback progress</span>
            <input type="range" min="0" max={progress.total||1} step="1" value={Math.min(progress.elapsed,progress.total)}
              disabled={!ready||failed||!progress.total} aria-valuetext={time(progress.elapsed)+' of '+time(progress.total)}
              onChange={event=>{
                const seconds = Number(event.target.value)
                player.current?.seekTo(seconds,true)
                setProgress(previous=>({...previous,elapsed:seconds}))
              }}/>
            <span>{time(progress.total)}</span>
          </label>
          {failed && <p className="radio-fallback" role="status">Use the video player or open the original upload below.</p>}
          <a className="radio-credit" href={watchRecording(track.id)} target="_blank" rel="noreferrer">
            YouTube · {track.creator} <ArrowUpRight size={14} aria-hidden="true"/>
          </a>
        </div>
        {!collapsed && <section className="radio-queue" aria-label="Track queue">
          <h3><ListMusic size={17} aria-hidden="true"/> Track queue</h3>
          <ol>{radioTracks.map((recording,i)=><li key={recording.id}>
            <button type="button" aria-current={i===index?'true':undefined} onClick={()=>choose(i)}>
              <span className="radio-track-number">{i===index ? <AudioLines size={17} aria-hidden="true"/> : String(i+1).padStart(2,'0')}</span>
              <span><strong>{recording.title}</strong><small>{recording.school}</small></span>
            </button>
          </li>)}</ol>
        </section>}
      </div>
    </aside>}
  </>
}
