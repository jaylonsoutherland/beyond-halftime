import { useState, type FormEvent } from 'react'
import { request, score, useApi } from './api'
import { Status } from './ui'

type Note = {text:string; score:number|null; seconds:number|null}
type Draft = Note & {revision:number}
export type Notes = {draft:Draft; published:Partial<Record<'jaylon'|'kyle',Note>>}
const analysts = {jaylon:'Jaylon', kyle:'Kyle'} as const

export function clockTime(seconds:number) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

export function ClipNotes({clipId,onPlay}: {clipId:string;onPlay:(seconds:number)=>void}) {
  const [refresh,setRefresh] = useState(0)
  const endpoint = '/members/clip-notes/'+clipId
  const notes = useApi<Notes>(endpoint,refresh)
  const [first,setFirst] = useState<Notes>()
  // Keep the editor mounted while the published notes refresh.
  const loaded = notes.data ?? first
  return <section className="clip-notes" aria-label="What I heard">
    <h4>What I heard</h4>
    {loaded ? <>
      <div className="clip-note-grid">
        {(Object.keys(analysts) as (keyof typeof analysts)[]).map(member=>{
          const note = loaded.published[member]
          return <div className="clip-note" key={member}>
            <strong>{analysts[member]}</strong>
            {note ? <>
              {note.score!==null && <span className="clip-note-score">{score(note.score)} / 10</span>}
              <p>{note.text}</p>
              {note.seconds!==null && <button type="button" className="text-button" onClick={()=>onPlay(note.seconds!)}>
                Hear {analysts[member]}’s moment at {clockTime(note.seconds)}
              </button>}
            </> : <p className="muted">No published take yet.</p>}
          </div>
        })}
      </div>
      <details className="clip-note-editor">
        <summary>Write my listening note</summary>
        <NoteForm endpoint={endpoint} initial={loaded.draft} onSaved={()=>{
          setFirst(loaded)
          setRefresh(count=>count+1)
        }}/>
      </details>
      {notes.error && <Status error={notes.error}/>}
    </> : <Status error={notes.error}/>}
  </section>
}

function NoteForm({endpoint,initial,onSaved}: {endpoint:string;initial:Draft;onSaved:()=>void}) {
  const [draft,setDraft] = useState(initial)
  const [timestamp,setTimestamp] = useState(initial.seconds===null ? '' : clockTime(initial.seconds))
  const [pending,setPending] = useState(false)
  const [message,setMessage] = useState<{text:string;error?:boolean}>()
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const publish = submitter instanceof HTMLButtonElement && submitter.value==='publish'
    const time = timestamp.trim()
    const parts = /^(\d{1,3}):([0-5]\d)$/.exec(time)
    if (time && !parts) {
      setMessage({text:'Use a timestamp like 2:54, or leave it blank.',error:true})
      return
    }
    const seconds = parts ? Number(parts[1])*60+Number(parts[2]) : null
    setPending(true)
    setMessage(undefined)
    try {
      const next = await request<Draft>(endpoint,{method:'PUT',body:{...draft,seconds,publish}})
      setDraft(next)
      setMessage({text:publish ? 'Your take is published.' : 'Private draft saved.'})
      onSaved()
    } catch (err) {
      setMessage({text:(err as Error).message,error:true})
    } finally {setPending(false)}
  }
  return <form className="clip-note-form" onSubmit={save}>
    <label className="field"><span>What stood out to you?</span>
      <textarea maxLength={2000} value={draft.text} onChange={event=>setDraft({...draft,text:event.target.value})}
        placeholder="Describe what you heard in your own words."/>
    </label>
    <div className="clip-note-fields">
      <label className="field"><span>Score out of 10 (optional)</span>
        <input type="number" min="1" max="10" step="0.1" value={draft.score ?? ''}
          onChange={event=>setDraft({...draft,score:event.target.value==='' ? null : event.target.valueAsNumber})}/>
      </label>
      <label className="field"><span>Video timestamp (optional)</span>
        <input type="text" value={timestamp} maxLength={6} placeholder="2:54" onChange={event=>setTimestamp(event.target.value)}/>
      </label>
    </div>
    <div className="button-row">
      <button className="button dark" type="submit" disabled={pending}>Save note draft</button>
      <button className="button gold" type="submit" value="publish" disabled={pending || !draft.text.trim()}>Publish my take</button>
    </div>
    {message && <p className={message.error ? 'form-error' : 'form-success'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
  </form>
}
