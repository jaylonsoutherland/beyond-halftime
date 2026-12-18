import curatedClips from '../../data/film-clips.json'
import { ArrowUpRight, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { KINDS } from './api'

export const filmSeason = 2026
export const gameDayPhases = ['zero', 'halftime', 'fifth'] as const

export type FilmClip = {
  youtube: string
  title: string
  event?: string
  creator: string
  performedOn: string
  kind: typeof gameDayPhases[number]
  bands: string[]
  moments?: {seconds:number;title:string}[]
}

export const filmClips = (curatedClips as FilmClip[]).sort((first, second) => second.performedOn.localeCompare(first.performedOn))

// Clip dates are calendar dates. UTC keeps an evening timezone from moving them back a day.
export const performanceDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})

export function FilmClipCard({clip}: {clip: FilmClip}) {
  return <article className="panel film-clip">
    <span className="micro">{KINDS[clip.kind]} · <time dateTime={clip.performedOn}>{performanceDate.format(new Date(clip.performedOn))}</time></span>
    <h3>{clip.title}</h3>
    <p>{clip.event && clip.event + ' · '}{clip.creator}</p>
    <a className="button dark" href={'https://www.youtube.com/watch?v=' + clip.youtube} target="_blank" rel="noreferrer"
      aria-label={'Watch ' + clip.title + ' ' + KINDS[clip.kind] + ' on YouTube · ' + (clip.event ? clip.event + ' · ' : '') + clip.creator}>
      <Play size={14} aria-hidden="true"/> Watch on YouTube <ArrowUpRight size={14} aria-hidden="true"/>
    </a>
  </article>
}

export function FilmRoomLinks() {
  return <nav className="film-phases" aria-label="Browse by performance type">
    {gameDayPhases.map(kind => <Link key={kind} to={'/performances?kind=' + kind}>{KINDS[kind]}</Link>)}
  </nav>
}
