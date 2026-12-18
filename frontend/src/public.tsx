import { BeatGuide } from './beat-experience'
import { BotyChampions, BotyFinals, BotyFinalsLink, botyFinals } from './boty-finals'
import { EditorialHome } from './editorial-home'
import { ConferenceBadge } from './conferences'
import { BattleWishlist } from './battle-wishlist'
import { PersonalRankings } from './personal-rankings'
import { StadiumBackdrop } from './stadium-backdrop'
import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Search, Trophy, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { createColumnHelper, flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type SortingState } from '@tanstack/react-table'
import { CORE, MODELS, PERSPECTIVES, label, publishedRankingName, score, useApi, type Band, type Publication, type Rank, type Ranking, type Snapshot } from './api'
import { BandCard, Crest, Movement, Section, Select, StadiumIcon, State, Status, Title } from './ui'
export { Compare, Library, Methodology, ProfilePage } from './analysis-pages'

const divisionLabel = (d: string) => ['I','II','III'].includes(d) ? 'Division ' + d : d
const byId = (bands: Band[], id: string) => bands.find(band => band.id === id)

export function Home({bands, publications, season, error, loading, member}: {member:boolean; bands: Band[]; publications: Publication[]; season: number; error?: string; loading: boolean}) {
  const [division, setDivision] = useState('I')
  const latest = publications.find(item => item.division === division && item.season === season)
  const own = useApi<Ranking>('/rankings?'+new URLSearchParams({season:String(season),division}))
  const featured = ['jackson', 'southern', 'famu'].map(id => byId(bands, id)).filter((b): b is Band => !!b)
  // The scoreboard uses a credited external poll when no Beyond Halftime positions qualify.
  const official = own.data?.rows.filter(row => row.rank !== null && row.band.division === division) || []
  return <>
    <div className="season-ribbon"><div className="shell"><span><i/> {season} SEASON</span><nav className="home-shortcuts" aria-label="Homepage tools"><a href="#my-rankings">Build your own rankings <ArrowDownRight size={15}/></a><a href="#battle-wishlist">Battle wishlist <ArrowDownRight size={15}/></a></nav></div></div>
    <div className="shell home">
      <div className="home-top">
        <section className="hero welcome-hero" aria-labelledby="welcome-heading">
          <div className="hero-content">
            <h1 id="welcome-heading">
              <span className="welcome-overline">
                <span className="stadium-crest" aria-hidden="true">
                  <StadiumIcon/>
                </span>
                Welcome to
              </span>{' '}
              <span className="welcome-wordmark">Beyond <em>Halftime</em></span>
            </h1>
            <p>HBCU marching band rankings, performance breakdowns, and stories from the field and the stands.</p>
            <div className="hero-actions">
              <Link className="button gold" to="/rankings">Explore rankings <ArrowRight size={17}/></Link>
              <Link className="button outline" to="/bands">Band directory</Link>
            </div>
          </div>
          <StadiumBackdrop/>
        </section>
        <aside className="scoreboard" aria-label="National rankings">
          <div className="board-heading"><div><span className="eyebrow"><i/> {official.length ? 'BEYOND HALFTIME' : latest ? publishedRankingName(latest) : 'EXTERNAL RANKINGS'}</span><h2>National rankings</h2></div><Trophy size={23}/></div>
          <div className="board-tabs" aria-label="Rankings division">{['I','II'].map(d => <button type="button" aria-pressed={d === division} className={d === division ? 'selected' : ''} onClick={() => setDivision(d)} key={d}>Division {d}</button>)}</div>
          {error || loading ? <Status error={error}/> : official.length ? <div className="board-list" key={division}>{official.slice(0, 5).map(r => <BoardRow key={r.band.id} band={r.band} rank={r.rank!} value={r.score} movement={r.movement}/>)}</div>
            : latest ? <div className="board-list" key={division}>{latest.entries.slice(0, 5).map(row => { const band = byId(bands,row.band); return band && <BoardRow key={row.band} band={band} rank={row.rank} movement={row.previous_rank == null ? null : row.previous_rank - row.rank} value={row.score}/> })}</div>
            : <State title="No published rankings for this division"/>}
          <div className="board-foot"><span>{official.length ? 'Live consensus' : latest ? latest.period + ' ' + latest.season + ' · Published rankings' : 'Published rankings'}</span><Link to={official.length ? '/rankings?division=' + division : '/external?division=' + division}>Full rankings <ArrowRight size={14}/></Link></div>
          <BotyFinalsLink division={division} season={season}/>
        </aside>
      </div>
      <BotyChampions season={season}/>
      <figure className="home-pull-quote">
        <blockquote><p>&ldquo;Passion is what remains when recognition is absent and applause has faded.&rdquo;</p></blockquote>
        <figcaption>&mdash; Jaylon Southerland</figcaption>
      </figure>
      <div className="conference-strip"><span>EXPLORE CONFERENCES</span>{CORE.map(conf => <Link to={'/conferences/'+conf.toLowerCase()} key={conf} data-conference={conf} aria-label={conf+' schools'}><ConferenceBadge conference={conf}/><ArrowUpRight size={15}/></Link>)}</div>
      <BeatGuide/>
      <EditorialHome bands={bands} season={season} publication={latest} member={member}/>
      <Section title="Featured bands" to="/bands" action="View band directory"><div className="cards">{featured.map(band => <BandCard key={band.id} band={band}/>)}</div></Section>
      <div className="home-editors"><PersonalRankings bands={bands}/><BattleWishlist bands={bands}/></div>
    </div>
  </>
}
function BoardRow({band, rank, value, movement}: {band: Band; rank: number; value: number | null; movement: number | null}) {
  return <Link to={'/bands/' + band.id} className="board-row"><span className="board-rank">{String(rank).padStart(2,'0')}</span><Crest band={band}/><div><strong>{band.name.replace(/ University(?: and A&M College)?$/, '')}</strong><small>{band.band || band.conference}</small></div><Movement value={movement}/><strong className="board-score">{score(value)}</strong></Link>
}

export function Directory({bands, loading, error}: {bands: Band[]; loading: boolean; error?: string}) {
  const [query, setQuery] = useState('')
  const [conference,setConference] = useState('')
  const [active,setActive] = useState(false)
  const matching = bands.filter(b => (!conference || b.conference === conference) && (!active || b.status === 'active') &&
    [b.name,b.band,b.abbreviation,b.location].some(field => field?.toLowerCase().includes(query.toLowerCase())))
  return <div className="shell page"><Title tag="The programs" title="Band directory">Explore HBCU marching bands by conference, institution, and location.</Title><div className="filters"><SearchField query={query} onChange={setQuery} placeholder="Search bands or schools"/><Select name="Conference" value={conference} options={{'':'All conferences', ...Object.fromEntries([...new Set(bands.map(b => b.conference))].sort().map(c => [c,c]))}} onChange={setConference}/><label className="check"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)}/> Verified active bands</label></div>
    {error || loading ? <Status error={error}/> : <><p className="muted">{matching.length} institutions</p>{matching.length ? <div className="cards">{matching.map(band => <BandCard key={band.id} band={band}/>)}</div> : <State title="No institutions match your search"/>}</>}</div>
}
export function SearchField({query,onChange,placeholder}: {query:string;onChange:(text:string)=>void;placeholder:string}) {
  return <div className="field search"><span aria-hidden="true">Search</span><div><Search size={16} aria-hidden="true"/><input aria-label="Search" value={query} placeholder={placeholder} onChange={e => onChange(e.target.value)}/></div>{query && <button type="button" className="text-button search-clear" aria-label="Clear search" onClick={()=>onChange('')}><X size={16}/></button>}</div>
}

const col = createColumnHelper<Rank>()
export function Rankings({season,bands}: {season:number;bands:Band[]}) {
  const [params,setParams] = useSearchParams()
  const [query,setQuery] = useState('')
  const [sorting,setSorting] = useState<SortingState>([])
  const [expanded,setExpanded] = useState('')
  const [limit,setLimit] = useState('all')
  const [archive,setArchive] = useState('')
  const years = useApi<number[]>('/seasons')
  const snapshots = useApi<Snapshot[]>('/snapshots')
  const model = params.get('model') || 'all'
  const year = params.get('season') || String(season)
  const division = params.get('division') || ''
  const conference = params.get('conference') || ''
  const perspective = params.get('perspective') || 'consensus'
  const canReset = Boolean(query || params.size || archive || limit!=='all' || sorting.length)
  const options = new URLSearchParams({season:year, model, perspective})
  if (division) options.set('division',division)
  if (conference && conference !== 'Other') options.set('conference', conference)
  const rank = useApi<Ranking>('/rankings?' + options)
  const saved = snapshots.data?.find(s => String(s.id) === archive)
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)

    // Changing a live filter leaves the archived snapshot.
    setArchive('')
    setParams(next)
  }
  const data = useMemo(() => {
    const rows = (saved?.rows || rank.data?.rows || []).filter(r => (!division || r.band.division === division) &&
      (conference === 'Other' ? !CORE.includes(r.band.conference) : !conference || r.band.conference === conference))
    return (limit === 'all' ? rows : rows.filter(r => r.rank !== null).slice(0,Number(limit))).filter(r => (r.band.name + ' ' + r.band.band).toLowerCase().includes(query.toLowerCase()))
  },[saved, rank.data, division, conference, limit, query])
  const columns = useMemo(() => [
    col.accessor('rank',{header:'Rank',cell:c=>c.getValue() ?? '—'}),
    col.accessor(r=>r.band.name,{id:'program',header:'Program',cell:({row})=><Link className="table-band" to={'/bands/' + row.original.band.id}><Crest band={row.original.band}/><span><strong>{row.original.band.name}</strong><small>{row.original.band.band}</small></span></Link>}),
    col.accessor(r=>r.band.conference,{id:'conference',header:'Conference'}),
    col.accessor(r=>r.band.division,{id:'division',header:'Division'}),
    col.accessor('previous_rank',{header:'Previous',cell:c=>c.getValue() ?? '—'}),
    col.accessor('movement',{header:'Move',cell:c=><Movement value={c.getValue()}/>}),
    col.accessor('score',{header:'Score',cell:c=><b>{score(c.getValue())}</b>}),
    col.accessor('sample',{header:'Sample'}),
    col.accessor('eligibility',{header:'Status',cell:c=>label(c.getValue())}),
  ],[])
  const table = useReactTable({data,columns,state:{sorting},onSortingChange:setSorting,getCoreRowModel:getCoreRowModel(),getSortedRowModel:getSortedRowModel()})
  return <div className="shell page"><Title tag="Beyond Halftime ratings" title={conference ? conference + ' rankings' : 'Rankings center'}>Human-scored performances, with published evidence and transparent criteria.</Title>
    <div className="filters"><Select name="Season" value={year} options={Object.fromEntries((years.data || [season]).map(y=>[y,String(y)]))} onChange={v=>update('season',v)}/><Select name="Perspective" value={perspective} options={PERSPECTIVES} onChange={v=>update('perspective',v)}/><Select name="Ranking model" value={model} options={MODELS} onChange={v=>update('model',v)}/><Select name="Division" value={division} options={{'':'All divisions',I:'Division I',II:'Division II',III:'Division III',NAIA:'NAIA'}} onChange={v=>update('division',v)}/><Select name="Conference" value={conference} options={{'':'All conferences',...Object.fromEntries([...new Set([...CORE,...bands.map(b=>b.conference),'Other'])].map(c=>[c,c]))}} onChange={v=>update('conference',v)}/><Select name="Show" value={limit} options={{all:'Full rankings',5:'Top 5',10:'Top 10',25:'Top 25'}} onChange={setLimit}/><SearchField query={query} onChange={setQuery} placeholder="Find a band"/>
    {snapshots.data?.length ? <Select name="Archive" value={archive} options={{'':'Live rankings',...Object.fromEntries(snapshots.data.map(s=>[s.id,s.season + ' / ' + MODELS[s.model] + ' / ' + s.date.slice(0,10)]))}} onChange={setArchive}/> : null}
    {canReset && <button className="button filter-reset" type="button" onClick={()=>{
      setParams({});setQuery('');setArchive('');setLimit('all');setSorting([]);setExpanded('')
    }}>Reset filters</button>}</div>
    {!saved && !rank.data ? <Status error={rank.error}/> : data.length === 0 ? <State title="No rankings match these filters">Official positions appear after analysts publish enough eligible evaluations. <Link to="/external">Browse published external rankings</Link>.</State> : <div className="table-wrap"><table><thead>{table.getHeaderGroups().map(group=><tr key={group.id}>{group.headers.map(h=><th key={h.id} aria-sort={h.column.getIsSorted()==='asc'?'ascending':h.column.getIsSorted()==='desc'?'descending':'none'}><button onClick={h.column.getToggleSortingHandler()}>{flexRender(h.column.columnDef.header,h.getContext())}{h.column.getIsSorted()==='asc'?' ↑':h.column.getIsSorted()==='desc'?' ↓':''}</button></th>)}<th>Details</th></tr>)}</thead>
    <tbody>{table.getRowModel().rows.flatMap(row => [<tr key={row.id}>{row.getVisibleCells().map(c=><td key={c.id}>{flexRender(c.column.columnDef.cell,c.getContext())}</td>)}<td><button className="text-button" aria-expanded={expanded===row.original.band.id} onClick={()=>setExpanded(expanded===row.original.band.id?'':row.original.band.id)}>Details</button></td></tr>,...(expanded===row.original.band.id?[<tr key={row.id+'detail'}><td colSpan={10}><RankDetails rank={row.original}/></td></tr>]:[])])}</tbody></table></div>}
  </div>
}
export function RankDetails({rank}: {rank:Rank}) {
  return <div className="rank-details"><div className="pills">{Object.entries(rank.categories).map(([key,value]) => <span key={key}>{label(key)} <b>{score(value)}</b></span>)}</div>
    <p>Standard deviation {score(rank.deviation,2)} · Analyst disagreement {score(rank.disagreement,2)} · Season improvement {score(rank.improvement,2)}</p>
    {rank.missing.length > 0 && <p>Missing components: {rank.missing.join(', ')}</p>}{rank.notes.map((note,i)=><blockquote key={i}>{note}</blockquote>)}</div>
}
export function External({bands,publications,season,loading,error}: {bands:Band[];publications:Publication[];season:number;loading:boolean;error?:string}) {
  const [params,setParams] = useSearchParams()
  const [selected,setSelected] = useState('')
  const [year,setYear] = useState(String(season))
  const [publisher,setPublisher] = useState('')
  const division = params.get('division') || 'I'
  const matching = publications.filter(p=>p.division===division && String(p.season)===year && (!publisher || publisher===p.publisher))
  const publication = matching.find(p=>String(p.id)===selected) || matching[0]
  const internal = useApi<Ranking>(publication ? '/rankings?division=' + division + '&season=' + publication.season : null)
  return <div className="shell page"><Title tag="Published polls" title="External rankings">Browse the published ESPN Band of the Year rankings and compare them with Beyond Halftime.</Title>
    {year === String(botyFinals.season) && (!publisher || publisher === 'Band of the Year') && <BotyFinals bands={bands}/>}
    <div className="filters"><Select name="Season" value={year} options={Object.fromEntries([...new Set([season,...publications.map(p=>p.season)])].map(y=>[y,String(y)]))} onChange={setYear}/><Select name="Division" value={division} options={Object.fromEntries([...new Set(['I','II',...publications.map(p=>p.division)])].map(d=>[d,divisionLabel(d)]))} onChange={d=>setParams({division:d})}/><Select name="Publication" value={publisher} options={{'':'All publishers',...Object.fromEntries(publications.map(p=>[p.publisher,publishedRankingName(p)]))}} onChange={setPublisher}/>
    {publication && <Select name="Ranking period" value={String(publication.id)} options={Object.fromEntries(matching.map(p=>[p.id,p.period + (publisher ? '' : ' · ' + publishedRankingName(p))]))} onChange={setSelected}/>}</div>
    {error || loading ? <Status error={error}/> : publication ? <><div className="section-head report-head"><div><h2>{publishedRankingName(publication)} / {publication.period} {publication.season}</h2><p>{publication.date || 'Publication date unavailable'}</p></div><a href={publication.url} target="_blank" rel="noreferrer">Original source <ArrowUpRight size={15}/></a></div>
      <div className="table-wrap"><table><thead><tr><th>Rank</th><th>Program</th><th>Published score</th><th>Previous</th><th>Move</th><th>BH Rank</th><th>Difference</th></tr></thead><tbody>{[...publication.entries].sort((a,b)=>a.rank-b.rank).map(row=>{ const band=byId(bands,row.band); const bh=internal.data?.rows.find(r=>r.band.id===row.band)?.rank; return <tr key={row.band}><td>{row.rank}</td><td>{band ? <Link className="table-band" to={'/bands/'+band.id}><Crest band={band}/><span><strong>{band.name}</strong><small>{band.band}</small></span></Link>:row.band}</td><td>{score(row.score,2)}</td><td>{row.previous_rank ?? '—'}</td><td><Movement value={row.previous_rank==null?null:row.previous_rank-row.rank}/></td><td>{bh ?? '—'}</td><td>{bh == null ? '—' : row.rank - bh}</td></tr>})}</tbody></table></div>
      {publication.methodology && <p className="muted">{publication.methodology}</p>}</> : <State title="No published ranking matches these filters"/>}</div>
}

