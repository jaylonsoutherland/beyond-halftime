import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { KINDS, MODELS, PERSPECTIVES, label, request, score, useApi, type Band, type Evaluation, type Method, type Observation, type Session, type Show } from './api'
import { Evidence, Select, State, Status, Title } from './ui'
import { Media } from './media'
import { parseExternalCsv } from './csv'

export function Admin({bands,season,session}: {bands:Band[];season:number;session:Session}) {
  return <div className="shell page"><Title tag="Editorial workspace" title="Beyond Halftime Studio">{session.user==='@local-owner' ? 'Local workspace · Evaluations by Jaylon' : 'Signed in as ' + label(session.user)}</Title>
    <nav className="admin-nav" aria-label="Studio navigation"><NavLink to="/studio" end>Evaluation Studio</NavLink>{session.role==='admin' && <><NavLink to="/studio/database">Database Manager</NavLink><NavLink to="/studio/rankings">Rankings Manager</NavLink><NavLink to="/studio/media">Media Studio</NavLink><NavLink to="/studio/settings">Settings</NavLink></>}</nav>
    <Routes><Route index element={<EvaluationStudio session={session} bands={bands}/>}/>{session.role==='admin' && <>
      <Route path="database" element={<Database session={session}/>}/><Route path="rankings" element={<ManageRankings session={session} season={season}/>}/><Route path="settings" element={<ManageSettings session={session}/>}/><Route path="media" element={<Media season={season} bands={bands}/>}/>
    </>}<Route path="*" element={<State title="This studio page is unavailable"><Link to="/studio">Return to Evaluation Studio</Link></State>}/></Routes></div>
}

function Input({name,field,type='text',required=true,autoComplete}: {name:string;field:string;type?:string;required?:boolean;autoComplete?:string}) {
  return <label className="field"><span>{name}</span><input name={field} type={type} required={required} autoComplete={autoComplete}/></label>
}
function Feedback({error, message}: {error?:string;message?:string}) {
  return error ? <p className="form-error" role="alert">{error}</p> : message ? <p className="form-success" role="status">{message}</p> : null
}
function useSave() {
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  async function save<T>(path:string, method:string, body:unknown, success:string) {
    setBusy(true); setError(''); setMessage('')
    try { const result = await request<T>(path,{method,body}); setMessage(success); return result }
    catch (err) {setError((err as Error).message); return undefined}
    finally {setBusy(false)}
  }
  return {save,error,message,busy,setError}
}

function EvaluationStudio({session,bands}: {session:Session;bands:Band[]}) {
  const [refresh,setRefresh] = useState(0)
  const [selected,setSelected] = useState('')
  const list = useApi<Show[]>('/admin/performances',refresh)
  const method = useApi<Method>('/methodology')
  const action = useSave()
  const show = list.data?.find(p=>String(p.id)===selected)
  async function create(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const result = await action.save<{id:number}>('/admin/performances','POST',Object.fromEntries(new FormData(form)),'Performance added.')
    if (result) { form.reset(); setSelected(String(result.id)); setRefresh(refresh+1) }
  }
  async function addVideo(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    if (await action.save('/admin/performances/'+selected+'/videos','POST',{title:fields.get('title'),url:fields.get('url'),verified:fields.has('verified'),embeddable:fields.has('embeddable')},'Footage saved.')) { form.reset(); setRefresh(refresh+1) }
  }
  const school = Object.fromEntries(bands.filter(b=>b.status==='active').map(b=>[b.id,b.name]))
  return <><div className="two-columns studio-grid"><section className="panel form-panel"><h2>Create performance</h2><form onSubmit={create}><label className="field"><span>Institution</span><select required name="band"><option value="">Choose an institution</option>{Object.entries(school).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label className="field"><span>Performance type</span><select name="kind">{Object.entries(KINDS).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><Input name="Event" field="event"/><Input name="Performance date" field="date" type="date"/><Input name="Opponent" field="opponent" required={false}/><Input name="Song" field="song" required={false}/><button className="button gold" disabled={action.busy}>Add performance</button></form></section>
    <section className="panel form-panel"><h2>Open performance</h2>{!list.data ? <Status error={list.error}/> : <Select name="Performance" value={selected} options={{'':'Choose a performance',...Object.fromEntries(list.data.map(show=>[show.id,show.date+' · '+show.event+' · '+(bands.find(b=>b.id===show.band)?.abbreviation||show.band)+' · '+KINDS[show.kind]]))}} onChange={setSelected}/>}
    {show && <><h3>Attach or verify footage</h3><p className="muted">Submit the same video URL to update its verification or playback settings.</p><form onSubmit={addVideo}><Input name="Video title" field="title"/><Input name="YouTube URL" field="url" type="url"/><label className="check"><input type="checkbox" name="verified"/> I verified that the video depicts this performance</label><label className="check"><input type="checkbox" name="embeddable" defaultChecked/> Allow embedded playback</label><button className="button dark" disabled={action.busy}>Save footage</button></form></>}<Feedback error={action.error} message={action.message}/></section></div>
    {show && <div className="two-columns studio-grid"><section className="panel"><h2>{show.event}</h2>{show.videos.length ? show.videos.map(v=><div key={v.id}><Evidence video={v}/><p className="muted">{v.verified ? 'Verified evidence' : 'Awaiting verification'}</p></div>) : <State title="No footage attached"/>}</section>
      {session.user==='admin' ? <State title="Analyst account required">Use an analyst account to score a performance.</State> : method.data ? <Editor show={show} method={method.data} key={show.id}/> : <Status error={method.error}/>}</div>}
  </>
}

export function Editor({show,method,endpoint,onSaved}: {
  show:Show;method:Method;endpoint?:string;onSaved?:(published:boolean)=>void
}) {
  const path = endpoint ?? '/admin/performances/'+show.id+'/evaluation'
  const saved = useApi<Evaluation|null>(path)
  if (saved.data === undefined) return <Status error={saved.error}/>
  return <EvaluationForm show={show} method={method} previous={saved.data} endpoint={path} onSaved={onSaved}/>
}
function EvaluationForm({show,method,previous,endpoint,onSaved}: {show:Show;method:Method;previous:Evaluation|null;endpoint:string;onSaved?:(published:boolean)=>void}) {
  const [scores,setScores] = useState(previous?.scores||{})
  const [notes,setNotes] = useState(previous?.notes||'')
  const [observations,setObservations] = useState<Observation[]>(previous?.observations||[])
  const [published,setPublished] = useState(previous?.published||false)
  const actions = useSave()
  const rubric = method.rubrics[show.kind==='halftime'?'halftime':'stands']
  const evidence = rubric.flatMap(category=>scores[category.key]==null?[]:[scores[category.key]!])
  const minimum = method.settings.data.minimum_categories
  async function saveDraft(publish:boolean) {
    const data = await actions.save(endpoint,'PUT',{scores,notes,observations,published:publish},publish?'Evaluation published.':'Private draft saved.')
    if (data) {setPublished(publish);onSaved?.(publish)}
  }
  const controls = (key:string) => <div className="score-control"><input type="range" aria-label={label(key)+' slider'} min={1} max={10} step={0.1} value={scores[key]??5} onChange={e=>setScores({...scores,[key]:Number(e.target.value)})}/><input type="number" aria-label={label(key)+' score'} min={1} max={10} step={0.1} placeholder="N/A" value={scores[key]??''} onChange={e=>setScores({...scores,[key]:e.target.value===''?null:Number(e.target.value)})}/><button type="button" onClick={()=>setScores({...scores,[key]:null})}>N/A</button></div>
  return <section className="panel form-panel"><h2>Score the performance</h2><div className="callout" aria-live="polite"><b>{evidence.length>=minimum ? score(evidence.reduce((sum,value)=>sum+value,0)*10/evidence.length)+' / 100' : 'Insufficient evidence'}</b><p>{evidence.length}/10 categories scored · {published ? 'Published' : 'Private draft'}</p><progress max={10} value={evidence.length} aria-label="Categories scored"/></div>
    {rubric.map(category=><div className="score-row" key={category.key}><h3>{category.name}</h3><p>{category.focus}</p>{controls(category.key)}<details><summary>Scoring anchors</summary><ol reversed start={10}>{Object.entries(category.anchors).reverse().map(([number,anchor])=><li key={number}>{anchor}</li>)}</ol></details></div>)}
    <details className="score-row"><summary>Optional specialty sections</summary>{method.sections.map(key=><div key={key}><h3>{label(key)}</h3><p>Assess the section independently for pitch, rhythmic accuracy, articulation and blend.</p>{controls(key)}</div>)}</details>
    <label className="field"><span>Editorial notes</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={5000}/></label>
    <h3>Timestamped observations</h3>{observations.map((o,i)=><div className="observation" key={i}><label className="field"><span>Seconds</span><input type="number" min={0} value={o.seconds} onChange={e=>setObservations(observations.map((value,j)=>j===i?{...value,seconds:Number(e.target.value)}:value))}/></label><label className="field"><span>Observation</span><input maxLength={180} value={o.text} onChange={e=>setObservations(observations.map((value,j)=>j===i?{...value,text:e.target.value}:value))}/></label><button className="text-button" onClick={()=>setObservations(observations.filter((_,j)=>j!==i))}>Remove</button></div>)}
    <button className="text-button" onClick={()=>setObservations([...observations,{seconds:0,text:''}])}>Add timestamp</button>
    <div className="button-row"><button className="button dark" disabled={actions.busy} onClick={()=>saveDraft(false)}>{published?'Unpublish to draft':'Save draft'}</button><button className="button gold" disabled={actions.busy} onClick={()=>saveDraft(true)}>{published?'Update publication':'Publish evaluation'}</button></div><Feedback error={actions.error} message={actions.message}/>
  </section>
}
function JsonForm({value,name,button,children,onSave}: {value:unknown;name:string;button:string;children?:ReactNode;onSave:(body:unknown)=>void}) {
  const [json,setJson] = useState(JSON.stringify(value,null,2))
  const [error,setError] = useState('')
  function submit(event:FormEvent) {
    event.preventDefault()
    try { const parsed:unknown=JSON.parse(json); setError(''); onSave(parsed) }
    catch {setError('Enter valid JSON.')}
  }
  return <form onSubmit={submit}><label className="field"><span>{name}</span><textarea className="code-entry" value={json} onChange={e=>setJson(e.target.value)} spellCheck={false}/></label>{children}<button className="button gold">{button}</button><Feedback error={error}/></form>
}
function Database({session}: {session:Session}) {
  const [selected,setSelected] = useState('')
  const [refresh,setRefresh] = useState(0)
  const bands = useApi<Band[]>('/bands',refresh)
  const action = useSave()
  const existing = bands.data?.find(b=>b.id===selected)
  const blank = {id:'',name:'',abbreviation:'',location:'',conference:'',division:'',band:null,status:'unknown',hbcu:true,source:'',band_source:null,verified:new Date().toISOString().slice(0,10),website:null,logo:null,director:null,description:null}
  return <section className="panel form-panel"><h2>Institution records</h2>{!bands.data ? <Status error={bands.error}/> : <>
    <Select name="Institution" value={selected} options={{'':'New institution',...Object.fromEntries(bands.data.map(b=>[b.id,b.name]))}} onChange={setSelected}/>
    <JsonForm key={selected} value={existing||blank} name="Institution record" button="Save institution" onSave={async body=>{const id=(body as Partial<Band>)?.id; if (!id) {action.setError('Provide an institution ID.');return} if (await action.save('/admin/bands/'+encodeURIComponent(id),'PUT',body,'Institution saved.')) {setRefresh(refresh+1);setSelected(id)} }}/>
    <Feedback error={action.error} message={action.message}/>
  </>}</section>
}
function ManageRankings({session,season}: {session:Session;season:number}) {
  const action = useSave()
  const [model,setModel] = useState('all')
  const [perspective,setPerspective] = useState('consensus')
  const [year,setYear] = useState(String(season))
  const example = {publisher:'',season,period:'',division:'I',date:null,url:'',methodology:'',entries:[{band:'',rank:1,previous_rank:null,score:null}]}
  const [csv,setCsv] = useState('')
  return <div className="two-columns"><section className="panel form-panel"><h2>Import external rankings</h2><p>Enter publication metadata and entries as JSON, or paste CSV rows to replace the entries. The CSV headers are <code>band,rank,previous_rank,score</code>.</p><JsonForm value={example} name="Publication JSON" button="Import publication" onSave={body=>{
    try { const publication=csv.trim()?{...(body as object),entries:parseExternalCsv(csv)}:body; void action.save('/admin/external','POST',publication,'Publication imported.') }
    catch (err) {action.setError((err as Error).message)}
  }}><label className="field"><span>Optional CSV entries</span><textarea value={csv} onChange={e=>setCsv(e.target.value)}/></label></JsonForm></section>
  <section className="panel form-panel"><h2>Archive a ranking</h2><label className="field"><span>Season</span><input type="number" value={year} onChange={e=>setYear(e.target.value)}/></label><Select name="Model" value={model} options={MODELS} onChange={setModel}/><Select name="Perspective" value={perspective} options={PERSPECTIVES} onChange={setPerspective}/><button className="button gold" disabled={action.busy} onClick={()=>action.save('/admin/snapshots?'+new URLSearchParams({season:year,model,perspective}),'POST',undefined,'Ranking snapshot saved.')}>Save ranking snapshot</button><Link to="/rankings">View archived rankings</Link><Feedback error={action.error} message={action.message}/></section></div>
}
function ManageSettings({session}: {session:Session}) {
  const [refresh,setRefresh] = useState(0)
  const method = useApi<Method>('/methodology',refresh)
  const history = useApi<{id:number;action:string;actor:string;date:string;data:unknown}[]>('/admin/audit',refresh)
  const action = useSave()
  return <div className="two-columns"><section className="panel form-panel"><h2>Methodology configuration</h2>{!method.data ? <Status error={method.error}/> : <><p>Current version {method.data.settings.id}</p><JsonForm value={method.data.settings.data} name="Weights and eligibility" button="Save new methodology version" onSave={async body=>{if(await action.save('/admin/settings','PUT',body,'New methodology version saved.'))setRefresh(refresh+1)}}/><Feedback error={action.error} message={action.message}/></>}</section>
  <section className="panel"><h2>Audit history</h2>{!history.data ? <Status error={history.error}/> : history.data.length ? history.data.map(item=><details className="anchors" key={item.id}><summary>{item.action} · {item.actor} · {item.date.slice(0,10)}</summary><pre>{JSON.stringify(item.data,null,2)}</pre></details>) : <State title="No changes logged"/>}</section></div>
}

