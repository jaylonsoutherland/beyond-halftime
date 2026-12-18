import { ArrowUpRight } from 'lucide-react'
import { bandSections, type SectionFamily } from './band-sections'

export function BandSectionLinks({id,family}: {id:string;family?:SectionFamily}) {
  const names=bandSections(id,family)
  if (!names.length) return null
  return <ul className="band-section-links">{names.map(section=><li key={section.name}>
    <a href={section.source} target="_blank" rel="noreferrer">
      {section.instrument && <span>{section.instrument}</span>}{section.name}<ArrowUpRight size={12}/>
    </a>
  </li>)}</ul>
}

