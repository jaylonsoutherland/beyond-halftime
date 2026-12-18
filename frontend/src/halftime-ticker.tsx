import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { botyFinals } from './boty-finals'

export function HalftimeTicker({season}: {season: number}) {
  const [paused, setPaused] = useState(false)

  const finals = botyFinals.matchups.map(({division, teams}) =>
    division + ' ' + teams.map(team => 'shortName' in team ? team.shortName : team.name).join(' vs. ')).join(' · ')

  function tickerLine(duplicate = false) {
    return <ul className={'ticker-headlines' + (duplicate ? ' ticker-copy' : '')} aria-hidden={duplicate || undefined}>
      <li>By <strong>Jaylon Southerland and Kyle Rogers II</strong></li>
      <li>Independent HBCU band coverage</li>
      <li><strong>Film Room</strong> Zero Quarter · Halftime · Fifth Quarter</li>
      {season === botyFinals.season && <li><strong>BOTY</strong> {finals} · <time dateTime={botyFinals.dateTime}>{botyFinals.shortDate}</time></li>}
    </ul>
  }

  return <footer className="halftime-ticker" aria-labelledby="ticker-title" data-paused={paused}>
    <span id="ticker-title" className="ticker-title">Halftime Wire</span>
    <div className="ticker-window" role="group" aria-label="Ticker headlines" tabIndex={0}>
      <div className="ticker-track">
        {tickerLine()}
        {/* Two copies let the track restart seamlessly. Screen readers get the first copy. */}
        {tickerLine(true)}
      </div>
    </div>
    <button type="button" className="ticker-toggle" onClick={() => setPaused(value => !value)}
      aria-label={paused ? 'Play ticker' : 'Pause ticker'} title={paused ? 'Play ticker' : 'Pause ticker'}>
      {paused ? <Play size={17} aria-hidden="true"/> : <Pause size={17} aria-hidden="true"/>}
    </button>
  </footer>
}
