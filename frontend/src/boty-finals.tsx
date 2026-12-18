import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Band } from './api'
import { Crest } from './ui'

// Championship results are separate from the published monthly rankings.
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
      champion: {id: 'ncat', school: 'North Carolina A&T', band: 'Blue & Gold Marching Machine', source: 'https://www.ncat.edu/news/2026/12/bgmm-national-champs.php'},
      teams: [{id: 'ncat', name: 'North Carolina A&T', shortName: 'A&T'}, {id: 'southern', name: 'Southern University', shortName: 'Southern'}],
      source: 'https://www.ncat.edu/news/2026/11/red-lobster-band-finals.php',
    },
    {
      division: 'II',
      champion: {id: 'virginiastate', school: 'Virginia State University', band: 'Trojan Explosion', source: 'https://hbcugameday.com/2026/12/12/virginia-state-university-band-wins-hbcu-national-championship/'},
      teams: [{id: 'albany', name: 'Albany State'}, {id: 'virginiastate', name: 'Virginia State'}],
      source: 'https://hbcugameday.com/2026/11/24/hbcu-bands-to-battle-for-red-lobster-band-of-the-year-in-atlanta/',
    },
  ],
}

export function BotyChampions({season}: {season: number}) {
  if (season !== botyFinals.season) return null
  return <section className="boty-champions" aria-labelledby="boty-champions-title">
    <header>
      <p className="eyebrow">2026 Red Lobster Band of the Year</p>
      <h2 id="boty-champions-title">Congratulations, national champions!</h2>
    </header>
    <ul>
      {botyFinals.matchups.map(({division, champion}) => <li key={division}>
        <Link to={'/bands/' + champion.id}>
          <img src={'/school-logos/' + champion.id + '.png'} alt="" width={52} height={52}/>
          <span>
            <small>Division {division} champion</small>
            <strong>{champion.school}</strong>
            <span>{champion.band}</span>
          </span>
        </Link>
      </li>)}
    </ul>
  </section>
}
export function BotyFinalsLink({division, season}: {division: string; season: number}) {
  const matchup = botyFinals.matchups.find(item => item.division === division)
  if (!matchup || season !== botyFinals.season) return null

  return <Link className="boty-finals-link" to={'/external?division=' + division}>
    <span>
      <span className="micro">Division {division} champion</span>
      <strong>{matchup.champion.school}</strong>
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
      {botyFinals.matchups.map(({division, teams, source, champion}) => (
        <article className="boty-matchup" key={division} aria-labelledby={'boty-division-' + division}>
          <h3 id={'boty-division-' + division}>Division {division} final</h3>
          <ul>
            {teams.map(team => {
              const band = bands.find(item => item.id === team.id)
              return <li key={team.id}>
                <Link to={'/bands/' + team.id}>
                  {band && <Crest band={band}/>}
                  <span><strong>{team.name}</strong>{band?.band && <small>{band.band}</small>}{team.id === champion.id && <small>National champion</small>}</span>
                </Link>
              </li>
            })}
          </ul>
          <a href={champion.source} target="_blank" rel="noreferrer">Division {division} championship result <ArrowUpRight size={13} aria-hidden="true"/></a>
          <a href={source} target="_blank" rel="noreferrer">Division {division} finalist announcement <ArrowUpRight size={13} aria-hidden="true"/></a>
        </article>
      ))}
    </div>
  </section>
}
