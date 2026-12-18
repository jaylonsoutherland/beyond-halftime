import { ComparisonScorecard } from './comparison-scorecard'
import { GameDayIndex } from './game-day'
import { FilmClipCard, filmClips, filmSeason, gameDayPhases } from './film-room'
import { bandSections } from './band-sections'
import { BandSectionLinks } from './band-section-links'
import { schoolAccent } from './school-accents'
import { lazy, Suspense, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { KINDS, MODELS, PERSPECTIVES, label, score, useApi, type Band, type Category, type Method, type Profile, type Publication, type Ranking, type Show } from './api'
import { Crest, Evidence, Section, Select, State, Status, Title } from './ui'

// Load the chart library only on pages that draw a chart.
const RadarPanel = lazy(()=>import('./charts').then(module=>({default:module.RadarPanel})))
const History = lazy(()=>import('./charts').then(module=>({default:module.History})))

export function Anchors({category}: {category: Category}) {
  return <details className="anchors"><summary>{category.name}</summary><div><p>{category.focus}</p><ol reversed start={10}>{Object.entries(category.anchors).sort(([a],[b])=>Number(b)-Number(a)).map(([number,text])=><li key={number} value={Number(number)}>{text}</li>)}</ol></div></details>
}
export function Methodology() {
  const method = useApi<Method>('/methodology')
  const [rubric,setRubric] = useState('stands')
  const settings = method.data?.settings
  return <div className="shell page"><Title tag="Behind the scores" title="Scoring methodology">The rubrics and evidence requirements that underpin the Beyond Halftime rankings.</Title>
    {!method.data || !settings ? <Status error={method.error}/> : <><div className="callout"><b>Methodology version {settings.id}</b><p>Each category uses a 1.0–10.0 scale in tenths. Normalization requires at least {settings.data.minimum_categories} of ten categories. An official position requires at least {settings.data.minimum_performances} eligible performances. Missing evidence is excluded.</p></div><div className="filters"><Select name="Rubric" value={rubric} options={{stands:'Zero Quarter, Fifth Quarter and stand-style performances',halftime:'Halftime show'}} onChange={setRubric}/></div>
    <div className="two-columns"><section className="panel"><h2>Observable scoring anchors</h2>{method.data.rubrics[rubric].map(category=><Anchors key={category.key} category={category}/>)}</section><section className="panel"><h2>Score classifications</h2><ol className="classifications" reversed start={10}>{[...method.data.classifications].reverse().map(text=><li key={text}>{text}</li>)}</ol><h2>Ranking weights</h2>{Object.entries(settings.data.weights).map(([model,weights])=><div key={model}><h3>{MODELS[model]}</h3><p>{Object.entries(weights).map(([key,value])=>KINDS[key]+' '+value+'%').join(' · ')}</p></div>)}<p>Analyst scores are combined for each performance first. Season rankings average eligible performances or apply the published performance-type weights.</p></section></div></>}
  </div>
}
function Timeline({shows}: {shows: Show[]}) {
  return shows.length ? <div className="shows">{shows.map(show=><ShowCard key={show.id} show={show}/>)}</div> : <State title="No published performances"/>
}
function ShowCard({show,band}: {show:Show;band?:Band}) {
  return <article className="panel show"><span className="micro"><CalendarDays size={15}/> {show.date} / {KINDS[show.kind]}</span><h3>{show.event}</h3>{band && <Link to={'/bands/'+band.id}>{band.name}</Link>}{(show.song || show.opponent) && <p>{[show.song,show.opponent && 'vs. '+show.opponent].filter(Boolean).join(' · ')}</p>}
    {show.videos.map(video=><Evidence key={video.id} video={video}/>)}
    {show.evaluations.map(e=><div className="evaluation" key={e.analyst}><strong>{label(e.analyst)} · {score(e.normalized)} / 100</strong><small>{e.evaluated_categories}/10 categories · Methodology v{e.version}</small>{e.notes && <blockquote>{e.notes}</blockquote>}{e.observations.map((o,i)=><p key={i}>{Math.floor(o.seconds/60)}:{String(o.seconds%60).padStart(2,'0')} · {o.text}</p>)}</div>)}</article>
}
export function Library({bands}: {bands:Band[]}) {
  const shows = useApi<Show[]>('/performances')
  const seasons = useApi<number[]>('/seasons')
  const [params,setParams] = useSearchParams()
  const [query,setQuery] = useState('')
  const year = params.get('season') ?? String(filmSeason)
  const school = params.get('band') || ''
  const requestedKind = params.get('kind') || ''
  const kind = Object.prototype.hasOwnProperty.call(KINDS, requestedKind) ? requestedKind : ''
  const search = query.trim().toLowerCase()
  const matchesSearch = (...fields: (string | null | undefined)[]) => fields.some(field => field?.toLowerCase().includes(search))
  const schoolName = (id: string) => bands.find(band => band.id === id)?.name
  const matching = shows.data?.filter(show =>
    (!year || String(show.season) === year) && (!kind || show.kind === kind) && (!school || show.band === school) &&
    matchesSearch(show.event, show.opponent, show.song, schoolName(show.band), ...show.videos.map(video => video.title))
  ) || []
  // The curated footage catalog is separate from analyst evaluations in the database.
  const matchingClips = filmClips.filter(clip =>
    (!year || String(filmSeason) === year) && (!kind || clip.kind === kind) && (!school || clip.bands.includes(school)) &&
    matchesSearch(clip.event, clip.title, clip.creator, ...clip.bands.map(schoolName))
  )
  const availableSeasons = [...new Set([...(seasons.data || []), filmSeason])].sort((a,b) => b-a)

  function filter(key: 'kind' | 'season' | 'band', value: string) {
    const next = new URLSearchParams(params)
    if (value || key === 'season') next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return <div className="shell page">
    <Title tag="The film room" title="Performance library">Browse fall {filmSeason} marching band footage by performance date, newest first.</Title>
    <GameDayIndex/>
    <div className="phase-picker" role="group" aria-label="Game-day footage">
      {['', ...gameDayPhases].map(phase => <button type="button" key={phase} aria-pressed={kind === phase}
        onClick={() => filter('kind', phase)}>{KINDS[phase] || 'All performances'}</button>)}
    </div>
    <div className="filters">
      <label className="field"><span>Search</span><input placeholder="Event, band, song or creator" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <Select name="Institution" value={school} options={{'':'All bands', ...Object.fromEntries(bands.map(band => [band.id, band.name]))}} onChange={value => filter('band', value)}/>
      <Select name="Season" value={year} options={{'':'All seasons', ...Object.fromEntries(availableSeasons.map(value => [value, value === filmSeason ? 'Fall ' + value : String(value)]))}} onChange={value => filter('season', value)}/>
      <Select name="Performance type" value={kind} options={{'':'All types', ...KINDS}} onChange={value => filter('kind', value)}/>
    </div>
    {matchingClips.length > 0 && <Section title="Creator footage">
      <div className="shows">{matchingClips.map(clip => <FilmClipCard key={clip.youtube} clip={clip}/>)}</div>
    </Section>}
    {!shows.data ? <Status error={shows.error}/> : matching.length > 0 ? <Section title="Performance archive">
      <div className="shows">{matching.map(show => <ShowCard key={show.id} show={show} band={bands.find(band => band.id === show.band)}/>)}</div>
    </Section> : matchingClips.length === 0 && <State title="No performances match these filters"/>}
  </div>
}
export function ProfilePage({season}: {season:number}) {
  const {id} = useParams()
  const [year,setYear] = useState('')
  const [model,setModel] = useState('all')
  const [perspective,setPerspective] = useState('consensus')
  const seasons = useApi<number[]>('/seasons')
  const profile = useApi<Profile>('/bands/'+id+'?'+new URLSearchParams({season:year||String(season),model,perspective}))
  const p = profile.data
  return <div className="shell page">{!p ? <Status error={profile.error}/> : <>
    <div className="profile-hero" style={schoolAccent(p.band.id)}><Crest band={p.band} large/><Title tag={p.band.conference+' / '+p.band.location} title={p.band.band || p.band.name}>{p.band.band ? p.band.name : 'Marching program status under review'}</Title><div className="profile-actions">
      <Link className="button dark" to={'/compare?bands='+p.band.id}>Compare this band <ArrowRight size={16}/></Link>
      <a className="button profile-secondary" href="#performance-timeline">Performance timeline</a>
    </div></div>
    <div className="filters"><Select name="Season" value={year||String(season)} options={Object.fromEntries((seasons.data||[season]).map(y=>[y,String(y)]))} onChange={setYear}/><Select name="Model" value={model} options={MODELS} onChange={setModel}/><Select name="Perspective" value={perspective} options={PERSPECTIVES} onChange={setPerspective}/></div>
    <div className="metrics">{[['National rank',p.national?.rank],['Conference rank',p.conference?.rank],['Score',p.national?.score == null ? null : score(p.national.score)],['Eligible performances',p.national?.sample ?? 0],['Analyst disagreement',p.national?.disagreement ?? null]].map(([name,value])=><div key={name}><span>{name}</span><b>{value ?? '—'}</b></div>)}</div>
    <div className="two-columns"><Section title="Category breakdown"><Suspense fallback={<Status/>}><RadarPanel values={[{name:p.band.abbreviation,categories:p.national?.categories||{}}]}/></Suspense></Section><Section title="Program information"><div className="panel"><p>{p.band.location} · {p.band.conference} · {p.band.division === 'NAIA' ? 'NAIA' : 'Division '+p.band.division}</p><p>Marching program status: {p.band.status === 'active' ? 'Verified active' : label(p.band.status)}.</p>{p.band.director && <p>Director: {p.band.director}</p>}{p.band.description && <p>{p.band.description}</p>}<p>Sources reviewed {p.band.verified}.</p><div className="simple-list"><a href={p.band.source} target="_blank" rel="noreferrer">Athletic affiliation <ArrowUpRight size={14}/></a>{p.band.band_source && <a href={p.band.band_source} target="_blank" rel="noreferrer">Marching band source <ArrowUpRight size={14}/></a>}{p.band.website && <a href={p.band.website} target="_blank" rel="noreferrer">University website <ArrowUpRight size={14}/></a>}</div></div></Section></div>
    <div className="two-columns"><Section title="Ranking history"><Suspense fallback={<Status/>}><History values={p.history.map(s=>({period:s.season+' / '+s.snapshot,rank:s.rank}))}/></Suspense></Section><Section title="External rankings" to="/external" action="All published polls">{p.external.length ? <div className="simple-list">{p.external.map(publication=><a key={publication.id} href={publication.url} target="_blank" rel="noreferrer">{publication.period} {publication.season} · {publication.publisher} · #{publication.entries[0].rank} <ArrowUpRight size={14}/></a>)}</div> : <State title="No published external entries"/>}</Section></div>
    {bandSections(p.band.id).length>0 && <Section title="Band sections"><div className="panel"><BandSectionLinks id={p.band.id}/></div></Section>}
    <Section title="Performance timeline" id="performance-timeline"><Timeline shows={p.performances}/></Section>
    <Section title="Scouting notes">{p.national?.notes.length ? p.national.notes.map((note,i)=><blockquote key={i}>{note}</blockquote>) : <State title="No published scouting notes"/>}</Section>
  </>}</div>
}
export function Compare({bands, season}: {bands: Band[]; season: number}) {
  const [params, setParams] = useSearchParams()
  const [model, setModel] = useState('all')
  const [year, setYear] = useState('')
  const [perspective, setPerspective] = useState('consensus')

  // Keep band selections in the URL so the matchup can be reopened from a link.
  const ids = [...new Set((params.get('bands') || '').split(',').filter(Boolean))].slice(0, 4)
  const selected = ids.map(id => bands.find(band => band.id === id)).filter((band): band is Band => !!band)
  const comparisonYear = year || String(season)

  const ranking = useApi<Ranking>('/rankings?' + new URLSearchParams({season: comparisonYear, model, perspective}))
  const library = useApi<Show[]>('/performances?season=' + comparisonYear)
  const publications = useApi<Publication[]>('/external')
  const years = useApi<number[]>('/seasons')

  const rows = selected.map(band => {
    const entry = ranking.data?.rows.find(row => row.band.id === band.id)
    const poll = publications.data?.find(item => item.division === band.division && String(item.season) === comparisonYear)
    const externalRank = poll?.entries.find(item => item.band === band.id)?.rank
    return {band, entry, externalRank}
  })
  const categories = [...new Set(rows.flatMap(({entry}) => Object.keys(entry?.categories ?? {})))]
  const metrics = [
    {name: 'National rank', values: rows.map(({entry}) => entry?.rank ?? '—')},
    {name: 'Score', values: rows.map(({entry}) => score(entry?.score))},
    {name: 'Evaluated performances', values: rows.map(({entry}) => entry?.sample ?? 0)},
    {name: 'Analyst disagreement', values: rows.map(({entry}) => score(entry?.disagreement, 2))},
    {name: 'External rank', values: rows.map(({externalRank}) => externalRank ?? '—')},
    ...categories.map(key => ({
      name: label(key),
      values: rows.map(({entry}) => score(entry?.categories[key])),
    })),
  ]

  const compareShows = (library.data ?? []).filter(show =>
    ids.includes(show.band) && (!KINDS[model] || show.kind === model))
  const hasMatchup = selected.length >= 2

  function selectBand(slot: number, id: string) {
    const next = [...ids]
    next[slot] = id
    setParams({bands: next.filter(Boolean).join(',')})
  }

  return <div className="shell page">
    <Title tag="Head-to-head analysis" title="Compare bands">Put two to four programs side by side.</Title>
    <div className="filters">
      <Select name="Season" value={comparisonYear}
        options={Object.fromEntries((years.data ?? [season]).map(item => [item, String(item)]))} onChange={setYear}/>
      <Select name="Performance model" value={model} options={MODELS} onChange={setModel}/>
      <Select name="Perspective" value={perspective} options={PERSPECTIVES} onChange={setPerspective}/>
    </div>
    <div className="filters compare-fields">
      {[0, 1, 2, 3].map(slot => {
        const current = ids[slot] || ''
        const options = bands.filter(band =>
          band.status === 'active' && (!ids.includes(band.id) || band.id === current))
        return <Select key={slot} name={'Band ' + (slot + 1)} value={current}
          options={{'': 'Select a program', ...Object.fromEntries(options.map(band => [band.id, band.name]))}}
          onChange={id => selectBand(slot, id)}/>
      })}
    </div>
    {/* Keep practice marks when a selection temporarily drops below two bands. */}
    <div hidden={!hasMatchup}><ComparisonScorecard bands={selected}/></div>
    {!hasMatchup ? <State title="Choose at least two programs"/>
      : !ranking.data ? <Status error={ranking.error}/>
      : <Section title="Published comparison">
        <div className="comparison-summary">
          {rows.map(({band, entry}) => <Link to={'/bands/' + band.id} key={band.id}>
            <Crest band={band}/>
            <strong>{band.name}</strong>
            <small>{band.band || band.conference}</small>
            <b>{entry?.rank == null ? 'Unranked' : '#' + entry.rank}</b>
            <small>Beyond Halftime national rank</small>
          </Link>)}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                {rows.map(({band}) => <th key={band.id}>
                  <Link className="table-band" to={'/bands/' + band.id}>
                    <Crest band={band}/>{band.name}<ArrowRight size={15}/>
                  </Link>
                </th>)}
              </tr>
            </thead>
            <tbody>
              {metrics.map(({name, values}, index) => <tr key={index}>
                <th scope="row">{name}</th>
                {rows.map(({band}, column) => <td key={band.id}>{values[column]}</td>)}
              </tr>)}
            </tbody>
          </table>
        </div>
      </Section>}
    {hasMatchup && <Section title="Related performances"><Timeline shows={compareShows}/></Section>}
  </div>
}
