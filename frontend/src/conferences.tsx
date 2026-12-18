import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { Band } from './api'
import { conferenceSeason, conferenceDirectories } from './conference-data'
import { Crest, State, Status, Title } from './ui'

export function ConferenceBadge({conference}: {conference:string}) {
  return <span className="conference-mark"><img src={'/conference-logos/'+conference.toLowerCase()+'.png'} alt={conference+' logo'} decoding="async"/></span>
}

export function Conferences() {
  return <div className="shell page"><Title tag="Conference directory" title="Conferences">Choose a conference to browse its school marching bands.</Title>
    <div className="conference-grid">{conferenceDirectories.map(conference=><Link className="conference-card conference-card-link"
      to={'/conferences/'+conference.id.toLowerCase()} key={conference.id} data-conference={conference.id} aria-label={conference.id+' schools'}>
      <ConferenceBadge conference={conference.id}/><h2>{conference.name}</h2>
      <p>{conference.groups.reduce((total,group)=>total+group.schools.length,0)} schools · {conference.division}</p>
      <span className="conference-card-action">View bands <ArrowRight size={16}/></span>
    </Link>)}</div>
    <Link className="other-roster-link" to="/conferences/other">Browse schools in other conferences <ArrowRight size={16}/></Link>
  </div>
}

export function ConferenceRoster({bands,loading,error}: {bands:Band[];loading:boolean;error?:string}) {
  const {conference:slug} = useParams()
  const conference = conferenceDirectories.find(item=>item.id.toLowerCase()===slug?.toLowerCase())
  const back = <Link className="roster-back" to="/conferences"><ArrowLeft size={15}/> All conferences</Link>
  if (!conference && slug!=='other') return <div className="shell page">{back}<State title="Conference not found"/></div>
  if (loading || error) return <div className="shell page">{back}<Status error={error}/></div>
  if (!conference) {
    const schools = bands.filter(band=>!conferenceDirectories.some(item=>item.id===band.conference))
    const groups = [...new Set(schools.map(band=>band.conference))].sort()
    return <div className="shell page">{back}<Title tag="Conference directory" title="Other conferences"/>
      <div className="roster-groups">{groups.map(group=><RosterGroup key={group} title={group} schools={schools.filter(band=>band.conference===group)}/>)}</div>
    </div>
  }
  const schoolCount = conference.groups.reduce((total,group)=>total+group.schools.length,0)
  return <div className="shell page">{back}
    <div className="conference-roster-title" data-conference={conference.id}>
      <ConferenceBadge conference={conference.id}/><Title tag={conferenceSeason+' band directory'} title={conference.name}>
        {schoolCount} schools · Alphabetical by school name
      </Title>
    </div>
    <div className={'roster-groups'+(conference.groups.length>1?' roster-divisions':'')}>
      {conference.groups.map(group=><RosterGroup key={group.label} title={group.label} schools={bands.filter(band=>group.schools.includes(band.id))}/>)}
    </div>
    <a className="roster-source" href={conference.source} target="_blank" rel="noreferrer">Conference source <ArrowUpRight size={14}/></a>
  </div>
}

function RosterGroup({title,schools}: {title:string;schools:Band[]}) {
  return <section className="roster-group" aria-label={title}>
    <h2>{title}</h2><RosterList schools={schools}/>
  </section>
}

function RosterList({schools}: {schools:Band[]}) {
  return <ul className="roster-list">{[...schools].sort((a,b)=>a.name.localeCompare(b.name,'en')).map(band=><li key={band.id}>
    <Link to={'/bands/'+band.id}><Crest band={band}/><span><strong>{band.name}</strong>
      <small>{band.band || 'Marching band status under review'}</small></span><ArrowRight size={16}/></Link>
  </li>)}</ul>
}

