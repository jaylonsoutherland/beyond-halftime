import { useRef, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, ClipboardList, GripVertical, Plus, X } from 'lucide-react'
import { request, score, useApi, type Band, type Category, type Method } from './api'
import { Crest, Select, Status } from './ui'
import { RankingWritingCoach } from './ranking-writing-coach'
import { RUBRIC_OPTIONS, ScoreInput, ScoringGuide, isValidMark, validMarks, type Rubric, type Scores } from './scorecard-fields'

type Phase = {id:string; name:string; weight:number; rubric:Rubric}
type Format = {id:string; title:string; limit:number|null; conference:string|null; phases:Phase[]}
export type Entry = {band:string; scores:Scores; phase_scores?:Record<string,Scores>; reasoning:string}
export type RankingList = {title:string; rubric:Rubric; entries:Entry[]; revision:number}

const custom:Format = {id:'custom',title:'Custom list',limit:null,conference:null,phases:[]}

export function PersonalRankings({bands, publishEnabled = false}: {bands:Band[];publishEnabled?:boolean}) {
  const method = useApi<Method>('/methodology')
  const formats = useApi<Format[]>('/my-list-formats')
  const [selected,setSelected] = useState(custom.id)
  // Keep opened editors mounted so changing formats preserves unsaved work.
  const [visited,setVisited] = useState([custom.id])
  const options = [custom,...(formats.data || [])]
  return <section className="personal-rankings" id="my-rankings" aria-labelledby="my-rankings-title">
    <div className="personal-rankings-heading">
      <span className="personal-rankings-icon"><ClipboardList size={27}/></span>
      <div><h2 id="my-rankings-title">Build your own rankings</h2>
      <p>Put bands in your order, score the performance from 1–10, and explain each placement. {publishEnabled ? 'Save a private draft or publish your scores for both members.' : 'Each draft is private.'}</p></div>
    </div>
    {options.length>1 && <nav className="personal-formats" aria-label="Personal ranking formats">{options.map(format=><button
      key={format.id} type="button" aria-pressed={selected===format.id} onClick={()=>{
        setSelected(format.id)
        setVisited(ids=>ids.includes(format.id)?ids:[...ids,format.id])
      }}>{format.title}</button>)}</nav>}
    {method.data ? options.filter(format=>visited.includes(format.id)).map(format=><div key={format.id}
      role="region" aria-label={format.title+' editor'} hidden={format.id!==selected}>
      <LoadedList bands={bands} rubrics={method.data!.rubrics} format={format} publishEnabled={publishEnabled}/>
    </div>) : <Status error={method.error}/>}
  </section>
}

function LoadedList({bands,rubrics,format,publishEnabled}: {bands:Band[];rubrics:Method['rubrics'];format:Format;publishEnabled:boolean}) {
  const endpoint = format.id===custom.id ? '/my-list' : '/my-lists/'+format.id
  const saved = useApi<RankingList>(endpoint)
  return saved.data ? <ListEditor bands={bands} rubrics={rubrics} saved={saved.data} format={format} endpoint={endpoint} publishEnabled={publishEnabled}/> :
    <Status error={saved.error === 'Not found.'
      ? 'The server needs an update. Restart Beyond Halftime from the terminal to open your list.'
      : saved.error}/>
}

function ListEditor({bands,rubrics,saved,format,endpoint,publishEnabled}: {bands:Band[];rubrics:Method['rubrics'];saved:RankingList;format:Format;endpoint:string;publishEnabled:boolean}) {
  const [list,setList] = useState(saved)
  const [choice,setChoice] = useState('')
  const [opened,setOpened] = useState('')
  const [feedback,setFeedback] = useState<{text:string;error?:boolean}|null>(null)
  const [pending,setPending] = useState(false)
  const dragging = useRef<number|null>(null)
  const [dropTarget,setDropTarget] = useState<number|null>(null)
  const [confirmRubric,setConfirmRubric] = useState<Rubric|null>(null)
  const isComposite = format.phases.length>0
  const slots = format.limit===null ? null : Math.max(0,format.limit-list.entries.length)
  const available = slots===0 ? [] : bands.filter(band=>band.status==='active' &&
    (!format.conference || band.conference===format.conference) && !list.entries.some(entry=>entry.band===band.id))
  const selected = choice && available.some(band=>band.id===choice) ? choice : ''
  const change = (next:RankingList) => {setList(next);setFeedback(null)}
  const updateEntry = (index:number, entry:Entry) => change({...list,entries:list.entries.map((row,i)=>i===index ? entry : row)})

  function addBand() {
    if (!selected) return
    change({...list,entries:[...list.entries,{band:selected,scores:{},reasoning:''}]})
    setOpened(selected)
    setChoice('')
  }
  // Dragging and the keyboard buttons both use the same reorder operation.
  function move(index:number, offset:number) {
    const reordered = list.entries.slice()
    const next = index + offset
    if (next < 0 || next >= reordered.length || next === index) return
    const [moving] = reordered.splice(index,1)
    reordered.splice(next,0,moving)
    change({...list,entries:reordered})
  }
  function changeRubric(rubric:Rubric) {
    if (rubric===list.rubric) return
    if (list.entries.some(entry=>Object.values(entry.scores).some(value=>value!==null))) setConfirmRubric(rubric)
    else applyRubric(rubric)
  }
  function applyRubric(rubric:Rubric) {
    change({...list,rubric,entries:list.entries.map(entry=>({...entry,scores:{}}))})
    setConfirmRubric(null)
  }
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const publish = publishEnabled && submitter instanceof HTMLButtonElement && submitter.value === 'publish'
    if (!list.title.trim()) {
      setFeedback({text:'Enter a title for your list.',error:true})
      return
    }
    // Include scores from collapsed entries and inactive phase tabs.
    const invalid = list.entries.find(entry => {
      const scorecards = [entry.scores, ...Object.values(entry.phase_scores ?? {})]
      return scorecards.some(marks => Object.values(marks).some(value => value !== null && !isValidMark(value)))
    })
    if (invalid) {
      setOpened(invalid.band)
      setFeedback({text:'Use scores from 1 to 10 in increments of 0.1, or leave the field blank.',error:true})
      return
    }
    setPending(true)
    setFeedback(null)
    let draftSaved = false
    try {
      const next = await request<RankingList>(endpoint,{method:'PUT',body:list})
      setList(next)
      draftSaved = true
      // Publish the revision returned by the save so the shared list matches this draft.
      if (publish) await request('/members/rankings/'+format.id+'?revision='+next.revision,{method:'POST'})
      setFeedback({text:publish ? 'Published for both members.' : 'Rankings saved.'})
    } catch (err) {
      setFeedback({text:(draftSaved ? 'Draft saved. ' : '')+(err as Error).message,error:true})
    } finally {setPending(false)}
  }
  return <form className="personal-rankings-form" onSubmit={save} noValidate>
    {slots!==null && <p className="format-note">{list.entries.length}/{format.limit} SWAC bands on this list.</p>}
    {isComposite && <p className="format-note">{format.phases.map(phase=>phase.name+' '+phase.weight+'%').join(' · ')}. Score each segment to see the combined average.</p>}
    <fieldset disabled={pending} className={'personal-settings'+(isComposite?' is-composite':'')}>
      <label className="field"><span>List title</span><input required maxLength={180} value={list.title} onChange={event=>change({...list,title:event.target.value})}/></label>
      {!isComposite && <Select name="Scoring rubric" value={list.rubric} options={RUBRIC_OPTIONS} onChange={rubric=>changeRubric(rubric as Rubric)}/>}
      <Select name="Choose a band" value={selected} options={{'':'Select a band',...Object.fromEntries(available.map(band=>[band.id,band.name]))}} onChange={setChoice}/>
      <button type="button" className="button dark" disabled={!selected} onClick={addBand}><Plus size={16}/> Add band</button>
    </fieldset>
    {confirmRubric && <div className="callout"><p>Switch rubrics and clear the existing scores? Your band order and explanations will stay.</p>
      <div className="button-row"><button type="button" className="button dark" onClick={()=>applyRubric(confirmRubric)}>Switch rubric</button><button type="button" className="text-button" onClick={()=>setConfirmRubric(null)}>Cancel</button></div>
    </div>}
    <ol className="personal-entries">
      {list.entries.map((entry,index)=>{
        const band = bands.find(band=>band.id===entry.band)
        const title = band?.band || band?.name || entry.band
        const cards = isComposite ? format.phases.map(phase=>({
          name:phase.name,weight:phase.weight,categories:rubrics[phase.rubric],
          marks:validMarks(rubrics[phase.rubric],entry.phase_scores?.[phase.id]||{}),
        })) : [{name:undefined,weight:100,categories:rubrics[list.rubric],marks:validMarks(rubrics[list.rubric],entry.scores)}]
        const count = cards.reduce((total,card)=>total+card.marks.length,0)
        const average = cards.every(card=>card.marks.length)
          ? cards.reduce((total,card)=>total+card.marks.reduce((sum,mark)=>sum+mark.value,0)/card.marks.length*card.weight/100,0)
          : null
        const expanded = opened===entry.band
        const detailsId = 'personal-details-'+(format.id===custom.id?'':format.id+'-')+entry.band
        return <li key={entry.band} className={'personal-entry'+(dropTarget===index?' is-drop-target':'')}
          onDragOver={event=>{
            if (dragging.current===null || pending) return
            event.preventDefault()
            event.dataTransfer.dropEffect='move'
            setDropTarget(index)
          }}
          onDrop={event=>{
            if (dragging.current===null || pending) return
            event.preventDefault()
            move(dragging.current,index-dragging.current)
            dragging.current=null
            setDropTarget(null)
          }}>
          <div className="personal-entry-head">
            <button type="button" className="personal-entry-summary" aria-expanded={expanded} aria-controls={detailsId} onClick={()=>setOpened(expanded?'':entry.band)}>
              <span className="personal-position">{index+1}</span>
              {band && <Crest band={band}/>}
              <span><strong>{title}</strong>{band?.band && <small>{band.name}</small>}</span>
              <span className="personal-average">{average!==null ? score(average)+'/10' : count>0 ? 'Partial' : 'Unscored'}<small>{count}/{cards.reduce((total,card)=>total+card.categories.length,0)} scored</small></span>
            </button>
            <div className="personal-reorder">
              <span className="drag-handle" title={'Drag to reorder '+title} aria-hidden="true" draggable={!pending}
                onDragStart={event=>{
                  dragging.current=index
                  event.dataTransfer.effectAllowed='move'
                  event.dataTransfer.setData('text/plain',entry.band)
                }}
                onDragEnd={()=>{dragging.current=null;setDropTarget(null)}}><GripVertical size={18}/></span>
              <button type="button" onClick={()=>move(index,-1)} disabled={index===0 || pending} aria-label={'Move '+title+' up'}><ArrowUp size={16}/></button>
              <button type="button" onClick={()=>move(index,1)} disabled={index===list.entries.length-1 || pending} aria-label={'Move '+title+' down'}><ArrowDown size={16}/></button>
              <button type="button" disabled={pending} onClick={()=>change({...list,entries:list.entries.filter(row=>row.band!==entry.band)})} aria-label={'Remove '+title}><X size={16}/></button>
            </div>
          </div>
          <fieldset className="personal-entry-details" hidden={!expanded} disabled={pending} id={detailsId}>
            <p>Leave a score blank for N/A. The average only uses scored categories.</p>
            <ScorecardEditor entry={entry} format={format} rubric={list.rubric} rubrics={rubrics} onChange={next=>updateEntry(index,next)}/>
            <label className="field"><span>Why did you rank this band here?</span><textarea value={entry.reasoning} maxLength={3000}
              onChange={event=>updateEntry(index,{...entry,reasoning:event.target.value})}
              placeholder="Use the rubric to explain what stood out in the performance."/></label>
            <RankingWritingCoach band={title} rank={index+1} cards={cards} note={entry.reasoning}
              onUse={reasoning=>updateEntry(index,{...entry,reasoning})}/>
          </fieldset>
        </li>
      })}
    </ol>
    {!list.entries.length && <p className="personal-empty">Add a band to start your list.</p>}
    <div className="personal-save"><button type="submit" className="button dark" disabled={pending}>{pending?'Saving…':'Save my rankings'}</button>
      {publishEnabled && <button type="submit" value="publish" className="button gold" disabled={pending || !list.entries.length}>Publish scores</button>}
      {feedback && <p role={feedback.error?'alert':'status'} className={feedback.error?'form-error':'form-success'}>{feedback.text}</p>}
    </div>
  </form>
}

function ScorecardEditor({entry,format,rubric,rubrics,onChange}: {entry:Entry;format:Format;rubric:Rubric;rubrics:Method['rubrics'];onChange:(entry:Entry)=>void}) {
  const [selected,setSelected] = useState(format.phases[0]?.id)
  const phase = format.phases.find(item=>item.id===selected)
  const current = phase ? entry.phase_scores?.[phase.id] || {} : entry.scores
  return <>
    {phase && <div className="phase-picker" aria-label="Game segment">{format.phases.map(item=><button type="button" key={item.id}
      aria-pressed={item.id===phase.id} onClick={()=>setSelected(item.id)}>{item.name} · {item.weight}%</button>)}</div>}
    <div className="personal-metrics">{rubrics[phase?.rubric||rubric].map(category=><Metric key={category.key} category={category}
      value={current[category.key]??null} onChange={value=>{
        const updated = {...current,[category.key]:value}
        onChange(phase ? {...entry,phase_scores:{...entry.phase_scores,[phase.id]:updated}} : {...entry,scores:updated})
      }}/>)}</div>
  </>
}

function Metric({category,value,onChange}: {category:Category;value:number|null;onChange:(value:number|null)=>void}) {
  return <div className="personal-metric">
    <label className="field"><span>{category.name}</span>
      <ScoreInput value={value} onChange={onChange}/></label>
    <details><summary>Scoring guide</summary><p>{category.focus}</p>
      <ol reversed start={10}>{Object.entries(category.anchors).sort(([a],[b])=>Number(b)-Number(a)).map(([key,text])=><li key={key}>{text}</li>)}</ol>
    </details>
  </div>
}

