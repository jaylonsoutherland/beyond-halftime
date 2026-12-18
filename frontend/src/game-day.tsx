import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { KINDS, type Session } from './api'
import { filmClips, gameDayPhases, performanceDate, type FilmClip } from './film-room'
import { ClipNotes, clockTime } from './clip-notes'
import { isMember } from './members'
import { State, Title } from './ui'

type Replay = {name:string; id:string; date:string; clips:FilmClip[]}

// Pair the event name with its date so annual matchups get separate replays.
const replayGroups = new Map<string,Replay>()
for (const clip of filmClips) {
  if (!clip.event) continue
  const slug = clip.event.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
  const id = slug+'-'+clip.performedOn
  const group = replayGroups.get(id) ?? {name:clip.event,id,date:clip.performedOn,clips:[]}
  group.clips.push(clip)
  replayGroups.set(id,group)
}
const replays = [...replayGroups.values()].filter(replay=>new Set(replay.clips.map(clip=>clip.kind)).size>1)
export const boomboxReplayPath = '/performances/game-day/boombox-classic-2026-09-26'

export function GameDayIndex() {
  return <section className="section">
    <div className="section-head"><h2>Game-day replays</h2></div>
    <div className="replay-index">
      {replays.map(replay=><Link key={replay.id} to={'/performances/game-day/'+replay.id}>
        <span><strong>{replay.name}</strong><small>{performanceDate.format(new Date(replay.date))} · {gameDayPhases.filter(phase=>replay.clips.some(clip=>clip.kind===phase)).map(phase=>KINDS[phase]).join(' / ')}</small></span>
        <ArrowRight size={16} aria-hidden="true"/>
      </Link>)}
    </div>
  </section>
}

export function GameDayReplay({session}: {session:Session}) {
  const {id} = useParams()
  const replay = replays.find(item=>item.id===id)
  const [active,setActive] = useState<{id:string;seconds:number;attempt:number}|null>(null)
  const player = useRef<HTMLIFrameElement>(null)

  useEffect(()=>{
    if (!active) return
    player.current?.scrollIntoView({block:'center'})
    const closeOnHide = () => {if (document.hidden) setActive(null)}
    document.addEventListener('visibilitychange',closeOnHide)
    return ()=>document.removeEventListener('visibilitychange',closeOnHide)
  },[active])

  if (!replay) return <div className="shell page"><State title="Replay not found"><Link to="/performances">Visit the Film Room</Link></State></div>
  return <div className="shell page replay-page">
    <Link className="replay-back" to="/performances">← Film Room</Link>
    <Title tag="Game-day replay" title={replay.name}>
      <time dateTime={replay.date}>{performanceDate.format(new Date(replay.date))}</time>
    </Title>
    <nav className="film-phases" aria-label="Jump to a game-day phase">
      {gameDayPhases.map(phase=><a key={phase} href={'#'+phase}>{KINDS[phase]}</a>)}
    </nav>
    {gameDayPhases.map(phase=>{
      const clips = replay.clips.filter(clip=>clip.kind===phase)
      return <section className="replay-phase" id={phase} key={phase} aria-labelledby={'replay-'+phase}>
        <h2 id={'replay-'+phase}>{KINDS[phase]}</h2>
        {clips.length ? clips.map(clip=>{
          const playing = active?.id===clip.youtube
          const watchUrl = 'https://www.youtube.com/watch?v='+clip.youtube
          const play = (seconds=0) => {
            // Close Radio before starting the replay so the two players do not overlap.
            window.dispatchEvent(new Event('bh:replay-play'))
            setActive(previous=>({id:clip.youtube,seconds,attempt:(previous?.attempt ?? 0)+1}))
          }
          return <article className="replay-clip" key={clip.youtube}>
            <div className="replay-clip-head">
              <div><h3>{clip.title}</h3><p>{clip.creator}</p></div>
              <div className="replay-clip-actions">
                <button type="button" className="button dark" onClick={()=>playing ? setActive(null) : play()}>
                  <Play size={15} aria-hidden="true"/> {playing ? 'Close player' : 'Play here'}
                </button>
                <a href={watchUrl} target="_blank" rel="noreferrer" className="replay-out">YouTube <ArrowUpRight size={14} aria-hidden="true"/></a>
              </div>
            </div>
            {playing && <iframe ref={player} key={active.attempt} className="replay-video"
              src={'https://www.youtube-nocookie.com/embed/'+clip.youtube+'?autoplay=1&playsinline=1&start='+active.seconds}
              title={clip.title+' · '+clip.creator} referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>}
            {clip.moments && <div className="replay-moments">
              <h4>Listen for</h4>
              {clip.moments.map(moment=><button type="button" key={moment.seconds} onClick={()=>play(moment.seconds)}>
                <strong>{clockTime(moment.seconds)}</strong> {moment.title}
              </button>)}
            </div>}
            {isMember(session) && <ClipNotes clipId={clip.youtube} onPlay={play}/>}
          </article>
        }) : <p className="muted">Footage for this phase is still being sourced.</p>}
      </section>
    })}
  </div>
}
