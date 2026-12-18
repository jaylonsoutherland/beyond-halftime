import { ArrowRight, ArrowUpRight, AudioLines, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { KINDS, publishedRankingName, score, useApi, type Band, type Publication, type Show } from './api'
import type { Notes } from './clip-notes'
import { FilmRoomLinks, filmClips, performanceDate, type FilmClip } from './film-room'
import { boomboxReplayPath } from './game-day'
import { radioTracks, watchRecording } from './radio-tracks'
import { playRadioTrack } from './stadium-soundtrack'
import { Crest, Movement, Section, Status } from './ui'

const boomboxClip = 's_tI5_1vz0o'
const analysts = {jaylon:'Jaylon',kyle:'Kyle'} as const
const dateText = (date:string) => performanceDate.format(new Date(date))
const leadClip = filmClips[0]
// Choose a recent clip from each phase and give the lead matchup its own space.
const picks = ['zero','halftime','fifth'].flatMap(kind => {
  const clip = filmClips.find(item=>item.kind===kind && item.event!==leadClip?.event)
  return clip ? [clip] : []
}).sort((a,b)=>b.performedOn.localeCompare(a.performedOn))

function PerformanceLink({clip,lead=false}: {clip:FilmClip;lead?:boolean}) {
  return <article className={'film-clip editorial-performance'+(lead?' editorial-lead':'')}>
    <a href={watchRecording(clip.youtube)} target="_blank" rel="noreferrer">
      {lead && <div className="editorial-thumbnail">
        <img src={'https://i.ytimg.com/vi/'+clip.youtube+'/hqdefault.jpg'} alt="" width={480} height={360} loading="lazy"/>
        <span className="editorial-play"><Play size={22} aria-hidden="true"/></span>
      </div>}
      <div className="performance-copy">
        <span className="micro">{KINDS[clip.kind]} · <time dateTime={clip.performedOn}>{dateText(clip.performedOn)}</time></span>
        <h3>{clip.title} <ArrowUpRight size={16} aria-hidden="true"/></h3>
        <p>{clip.creator} on YouTube</p>
      </div>
    </a>
  </article>
}

function RankingMovement({bands,publication}: {bands:Band[];publication?:Publication}) {
  const movers = (publication?.entries ?? []).flatMap(entry => {
    const band = bands.find(item => item.id === entry.band)
    if (!band || entry.previous_rank == null || entry.previous_rank === entry.rank) return []
    return [{band,rank:entry.rank,change:entry.previous_rank-entry.rank}]
  }).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)).slice(0,4)
  return <Section title="Ranking movement" to={publication ? '/external?division='+publication.division : '/external'} action="Published poll">
    {publication && <p className="editorial-context">{publishedRankingName(publication)} · {publication.period} {publication.season}</p>}
    {movers.length ? <ul className="editorial-list movement-list">{movers.map(({band,rank,change})=><li key={band.id}>
      <Link to={'/bands/'+band.id}><Crest band={band}/><strong>{band.name}</strong><span className="movement-rank">#{rank}</span>
        <span title="Positions gained or lost since the prior poll"><Movement value={change}/></span>
      </Link>
    </li>)}</ul> : <p className="editorial-empty">Previous positions are needed to show movement.</p>}
  </Section>
}

function Rivalry({bands}: {bands:Band[]}) {
  const teams = bands.filter(band=>['jackson','southern'].includes(band.id))
  return <section className="rivalry-spotlight" aria-labelledby="rivalry-title">
    <div className="rivalry-copy"><span className="micro">Rivalry spotlight</span>
      <h2 id="rivalry-title">The Boombox Classic</h2>
      <p>Jackson State and Southern, from zero quarter through the fifth.</p>
      <Link to={boomboxReplayPath}>Watch the Boombox Classic replay <ArrowRight size={16}/></Link>
    </div>
    <div className="rivalry-teams" aria-hidden="true">{teams.map(band=><Crest key={band.id} band={band} large/>)}</div>
  </section>
}

function AnalystDesk({member,season,bands}: {member:boolean;season:number;bands:Band[]}) {
  const notes = useApi<Notes>(member ? '/members/clip-notes/'+boomboxClip : null)
  const shows = useApi<Show[]>('/performances?season='+season)
  const published = Object.entries(notes.data?.published ?? {}).filter(([,note])=>note.text.trim())
  const evaluated = [...(shows.data ?? [])].filter(show=>show.evaluations.some(item=>item.published))
    .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3)
  return <div className="editorial-desk">
    <Section title="Analyst commentary" to={boomboxReplayPath} action="Replay and notes">
      {member && !notes.data && !notes.error ? <Status/> : published.length ? <div className="analyst-quotes">
        {published.map(([author,note])=><figure key={author}><blockquote>{note.text}</blockquote>
          <figcaption>{analysts[author as keyof typeof analysts]} · Boombox Classic</figcaption></figure>)}
      </div> : <p className="editorial-empty">{notes.error ?? 'Published listening notes will appear here. Open the replay to hear the performance.'}</p>}
    </Section>
    <Section title="Recent evaluations" to="/performances" action="Performance library">
      {!shows.data ? <Status error={shows.error}/> : evaluated.length ? <ul className="editorial-list evaluation-list">
        {evaluated.map(show=><li key={show.id}><Link to={'/bands/'+show.band}>
          <div><strong>{show.event || bands.find(band=>band.id===show.band)?.name || KINDS[show.kind]}</strong>
            <small>{KINDS[show.kind]} · <time dateTime={show.date}>{dateText(show.date)}</time></small></div>
          <span>{show.evaluations.filter(item=>item.published).map(item=>score(item.normalized)).join(' / ')}</span>
        </Link></li>)}
      </ul> : <p className="editorial-empty">No evaluations published for the {season} season yet.</p>}
    </Section>
  </div>
}

export function EditorialHome({bands,season,publication,member}: {bands:Band[];season:number;publication?:Publication;member:boolean}) {
  return <>
    <Section title="Recent performances" to="/performances" action="Open Film Room">
      <FilmRoomLinks/>
      <div className="editorial-films">
        {leadClip && <PerformanceLink clip={leadClip} lead/>}
        <section className="trending-films" aria-label="Trending performances">
          <header><h3>Trending performances</h3><span>Editor’s picks</span></header>
          {picks.map(clip=><PerformanceLink key={clip.youtube} clip={clip}/>)}
        </section>
      </div>
    </Section>
    <div className="editorial-split"><Rivalry bands={bands}/><RankingMovement bands={bands} publication={publication}/></div>
    <AnalystDesk member={member} season={season} bands={bands}/>
    <Section title="Featured arrangements">
      <ul className="arrangements">{radioTracks.map((track,index)=><li key={track.id}>
        <button type="button" onClick={()=>playRadioTrack(index)}>
          <span className="arrangement-icon"><AudioLines size={19} aria-hidden="true"/></span>
          <span><strong>{track.title}</strong><small>{track.band} · {track.school}</small></span>
          <Play size={17} aria-hidden="true"/>
        </button>
      </li>)}</ul>
    </Section>
  </>
}
