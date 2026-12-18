import { useState } from 'react'
import { MessageSquareText } from 'lucide-react'
import { draftReasoning, polishReasoning, type Scorecard } from './ranking-writing'

export function RankingWritingCoach({band,rank,cards,note,onUse}: {band:string;rank:number;cards:Scorecard[];note:string;onUse:(note:string)=>void}) {
  const [draft,setDraft] = useState('')
  const [intent,setIntent] = useState('')
  const hasMarks = cards.some(card=>card.marks.length>0)
  return <details className="rank-coach">
    <summary><MessageSquareText size={16}/> Help me explain this ranking</summary>
    <div className="rank-coach-content">
      <p>Want a starting point from your scorecard, or a light edit of what you wrote?</p>
      <div className="rank-coach-actions">
        <button type="button" className="button dark" disabled={!hasMarks} onClick={()=>{
          setDraft(draftReasoning(band,rank,cards));setIntent('Draft from your scores')
        }}>Draft from my scores</button>
        <button type="button" className="button dark" disabled={!note.trim()} onClick={()=>{
          setDraft(polishReasoning(note));setIntent('Polished wording')
        }}>Polish my wording</button>
      </div>
      {intent && <div className="rank-coach-answer">
        <label className="field"><span>{intent}</span><textarea value={draft} onChange={event=>setDraft(event.target.value)} maxLength={3000}/></label>
        <div className="rank-coach-actions">
          <button type="button" className="button gold" disabled={!draft.trim()} onClick={()=>{onUse(draft);setIntent('')}}>Use this draft</button>
          <button type="button" className="text-button" onClick={()=>setIntent('')}>Dismiss</button>
        </div>
      </div>}
    </div>
  </details>
}

