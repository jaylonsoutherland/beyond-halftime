import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Band } from './api'
import { Crest } from './ui'

// Finalists come from the event announcement. The monthly polls are a separate publication.
export const botyFinals = {
  season: 2026,
  dateTime: '2026-12-11T19:00:00-05:00',
  dateLabel: 'Friday, December 11, 2026 · 7 p.m. ET',
  shortDate: 'Dec. 11 · 7 p.m. ET',
  venue: 'Mercedes-Benz Stadium',
  city: 'Atlanta, GA',
  eventUrl: 'https://www.mercedesbenzstadium.com/events/band-of-the-year-3',
  matchups: [
    {
      division: 'I',
      teams: [{id: 'ncat', name: 'North Carolina A&T', shortName: 'A&T'}, {id: 'southern', name: 'Southern University', shortName: 'Southern'}],
      source: 'https://www.ncat.edu/news/2026/11/red-lobster-band-finals.php',
    },
    {
      division: 'II',
      teams: [{id: 'albany', name: 'Albany State'}, {id: 'virginiastate', name: 'Virginia State'}],
      source: 'https://hbcugameday.com/2026/11/24/hbcu-bands-to-battle-for-red-lobster-band-of-the-year-in-atlanta/',
    },
  ],
}

export function BotyFinalsLink({division, season}: {division: string; season: number}) {
  const matchup = botyFinals.matchups.find(item => item.division === division)
  if (!matchup || season !== botyFinals.season) return null

  return <Link className="boty-finals-link" to={'/external?division=' + division}>
    <span>
      <span className="micro">Division {division} final · <time dateTime={botyFinals.dateTime}>{botyFinals.shortDate}</time></span>
      <strong>{matchup.teams.map(team => team.name).join(' vs. ')}</strong>
    </span>
    <ArrowRight size={16} aria-hidden="true"/>
  </Link>
}

export function BotyFinals({bands}: {bands: Band[]}) {
  return <section className="boty-finals" aria-labelledby="boty-finals-title">
    <header className="boty-finals-heading">
      <div>
        <h2 id="boty-finals-title">Red Lobster Band of the Year Finals</h2>
        <p><time dateTime={botyFinals.dateTime}>{botyFinals.dateLabel}</time></p>
        <p>{botyFinals.venue} · {botyFinals.city}</p>
      </div>
      <a href={botyFinals.eventUrl} target="_blank" rel="noreferrer">Event details <ArrowUpRight size={15} aria-hidden="true"/></a>
    </header>
    <div className="boty-matchups">
      {botyFinals.matchups.map(({division, teams, source}) => (
        <article className="boty-matchup" key={division} aria-labelledby={'boty-division-' + division}>
          <h3 id={'boty-division-' + division}>Division {division} final</h3>
          <ul>
            {teams.map(team => {
              const band = bands.find(item => item.id === team.id)
              return <li key={team.id}>
                <Link to={'/bands/' + team.id}>
                  {band && <Crest band={band}/>}
                  <span><strong>{team.name}</strong>{band?.band && <small>{band.band}</small>}</span>
                </Link>
              </li>
            })}
          </ul>
          <a href={source} target="_blank" rel="noreferrer">Division {division} finalist announcement <ArrowUpRight size={13} aria-hidden="true"/></a>
        </article>
      ))}
    </div>
  </section>
}
