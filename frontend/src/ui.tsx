import { schoolAccent } from './school-accents'
import { useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, AudioLines, ChevronRight, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { type Band, type Video } from './api'

export function StadiumIcon() {
  return (
  <svg viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false">
    <path d="M11 19V9m42 10V9M5 5h12v5H5zm42 0h12v5H47z"/>
    <ellipse cx="32" cy="24" rx="26" ry="9"/>
    <ellipse cx="32" cy="24" rx="16" ry="4.5"/>
    <path d="M6 24v6c0 6 12 11 26 11s26-5 26-11v-6M16 32v5m8-3v6m8-5v6m8-7v6m8-8v5"/>
    <path d="M28 23h8m-4-2v5"/>
  </svg>
  )
}

export function Brand({stadium = false}: {stadium?:boolean}) {
  return <Link className="brand" to="/" aria-label="Beyond Halftime home">
    <span className={stadium ? 'brand-mark brand-mark-stadium' : 'brand-mark'} aria-hidden="true">
      {stadium ? <StadiumIcon/> : <AudioLines size={25}/>}
    </span>
    <span>BEYOND<br/><b>HALFTIME</b></span>
  </Link>
}
export function Title({ tag, title, children }: {tag: string; title: string; children?: ReactNode}) {
  return <div className="page-title"><span className="eyebrow"><i/>{tag}</span><h1>{title}</h1>{children && <p>{children}</p>}</div>
}
export function Section({ title, to, action, id, children }: {title: string; id?:string; to?: string; action?: string; children: ReactNode}) {
  return <section className="section" id={id}><div className="section-head"><h2>{title}</h2>{to && <Link to={to}>{action || 'Explore'} <ArrowRight size={16}/></Link>}</div>{children}</section>
}
export function State({ title, children }: {title: string; children?: ReactNode}) {
  return <div className="empty"><CircleAlert size={23} strokeWidth={1.5}/><strong>{title}</strong>{children && <p>{children}</p>}</div>
}
export function Status({error}: {error?: string}) { return error ? <State title={error}/> : <div className="loading-skeleton" role="status"><span className="sr-only">Loading…</span><div aria-hidden="true"><i/><i/><i/></div></div> }
export function Crest({band, large = false}: {band: Band; large?: boolean}) {
  const [failed, setFailed] = useState<string[]>([])
  const logo = [band.logo, band.official_logo].find(value => value && !failed.includes(value))
  return <span className={'crest' + (large ? ' large' : '') + (logo ? ' crest-image' : '')}>{logo ?
    <img src={logo} alt="" decoding="async" onError={() => setFailed(previous=>[...previous,logo])}/> : band.abbreviation}</span>
}
export function Movement({value}: {value: number | null | undefined}) {
  if (!value) return <span className="neutral" role="img" title={value === 0 ? 'No movement' : 'No previous rank'} aria-label={value === 0 ? 'Unchanged' : 'No previous rank'}>—</span>
  return <span className={'movement ' + (value > 0 ? 'rise' : 'fall')} role="img"
    title={(value>0?'Up ':'Down ')+Math.abs(value)+' positions'} aria-label={(value>0?'Up ':'Down ')+Math.abs(value)+' positions'}>{value > 0 ? <ArrowUpRight size={15}/> : <ArrowDownRight size={15}/>} {Math.abs(value)}</span>
}
export function BandCard({band}: {band: Band}) {
  return <Link className="band-card" style={schoolAccent(band.id)} to={'/bands/' + band.id}><Crest band={band} large/><div><span className="micro">{band.conference} / {band.division === 'NAIA' ? band.division : 'DIV ' + band.division}</span><h3>{band.band || band.name}</h3><p>{band.band ? band.name : 'Program status under review'}</p></div><ChevronRight size={17}/></Link>
}
export function Select({name, value, options, onChange}: {name: string; value: string; options: Record<string, string>; onChange: (value: string) => void}) {
  return <label className="field"><span>{name}</span><select value={value} onChange={event => onChange(event.target.value)}>{Object.entries(options).map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></label>
}
export function Evidence({video}: {video: Video}) {
  return <div className="evidence">{video.embeddable && <iframe loading="lazy" title={video.title} src={'https://www.youtube-nocookie.com/embed/' + video.youtube} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen/>}<a href={video.url} target="_blank" rel="noreferrer">{video.title} <ArrowUpRight size={14}/></a></div>
}
