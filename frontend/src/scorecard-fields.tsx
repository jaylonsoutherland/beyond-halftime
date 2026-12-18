import type { Category } from './api'
import type { Mark } from './ranking-writing'

export type Rubric = 'stands' | 'halftime'
export type Scores = Record<string,number|null>
export const RUBRIC_OPTIONS = {stands:'Stands / Zero and Fifth Quarter',halftime:'Halftime show'}

export function isValidMark(value:number|null|undefined):value is number {
  return value!=null && Number.isFinite(value) && value>=1 && value<=10 &&
    Math.abs(value*10-Math.round(value*10))<=0.00001
}

export function validMarks(categories:Category[],scores:Scores):Mark[] {
  return categories.flatMap(category=>{
    const value = scores[category.key]
    return isValidMark(value) ? [{name:category.name,value}] : []
  })
}

export function ScoreInput({value,onChange}: {value:number|null;onChange:(value:number|null)=>void}) {
  return <input type="number" min="1" max="10" step="0.1" inputMode="decimal" value={value??''} placeholder="N/A"
        onChange={event=>onChange(event.target.value===''?null:event.target.valueAsNumber)}/>
}

export function ScoringGuide({category}: {category:Category}) {
  return <details><summary>Scoring guide</summary><p>{category.focus}</p>
      <ol reversed start={10}>{Object.entries(category.anchors).sort(([a],[b])=>Number(b)-Number(a)).map(([key,text])=><li key={key}>{text}</li>)}</ol></details>
}
