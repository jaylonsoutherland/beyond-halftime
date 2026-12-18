import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { label, request, score, useApi, type Band, type Session } from './api'
import { Beat, MemberAppearance, type Dashboard } from './beat'
import { MemberEvaluations } from './member-evaluations'
import { PersonalRankings, type Entry } from './personal-rankings'
import { Crest, Select, State, Status, Title } from './ui'

const defaultNames = {jaylon:'Jaylon',kyle:'Kyle'}
type Member = keyof typeof defaultNames
type Published = {
  title:string
  rubric:string
  entries:(Entry & {average:number|null})[]
  phases:{id:string;name:string;weight:number;rubric:string}[]
}
type PublishedLists = Partial<Record<Member,Published>>

export function isMember(session:Session) {
  return session.user==='@local-owner' || session.user==='jaylon' || session.user==='kyle'
}

export function Members({bands,session,passwordMode}: {bands:Band[];session:Session;passwordMode:boolean}) {
  const names = {...defaultNames,...session.member_names}
  const {view} = useParams()
  const [params,setParams] = useSearchParams()
  const format = params.get('format') || 'custom'
  const editing = view==='edit'
  const hasAccount = passwordMode && session.user!=='@local-owner'
  const account = view==='account' && hasAccount
  const consensus = view==='consensus'
  const clubhouse = view==='clubhouse'
  const evaluating = view==='evaluations'
  const [refresh,setRefresh] = useState(0)
  const [announcement,setAnnouncement] = useState('')
  const signedMember = session.user==='jaylon' || session.user==='kyle' ? session.user : null
  const dashboard = useApi<Dashboard>(signedMember ? '/members/dashboard' : null,refresh)
  const needsLists = Boolean(signedMember && !editing && !account && !clubhouse && !evaluating)
  const member = view==='kyle' ? 'kyle' : 'jaylon'
  const ownMember = session.user==='kyle' ? 'kyle' : 'jaylon'
  const formats = useApi<{id:string;title:string}[]>('/my-list-formats')
  const lists = useApi<PublishedLists>(needsLists ? '/members/rankings/'+encodeURIComponent(format) : null)
  const pathFor = (target:string) => '/members/'+target+(format==='custom' || target==='edit' ? '' : '?format='+encodeURIComponent(format))
  const [copyMessage,setCopyMessage] = useState('')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + pathFor(member))
      setCopyMessage('Link copied.')
    } catch {
      setCopyMessage('Copy the address from your browser.')
    }
  }

  if (!isMember(session)) return <div className="shell page"><div className="page-title"><h1>Members only</h1></div></div>
  const title = clubhouse ? 'Your clubhouse' : evaluating ? 'My evaluations' : account ? 'My account' : editing ? 'Edit my scores' : consensus ? 'Beyond Halftime Consensus' : names[member]+'’s Rankings'
  return <div className="shell page">
    <Title tag="Members only" title={title}/>
    <nav className="member-tabs" aria-label="Members">
      {Object.entries({clubhouse:'Clubhouse',jaylon:names.jaylon+'’s Rankings',kyle:names.kyle+'’s Rankings',consensus:'BH Consensus',edit:'Edit my scores',evaluations:'My evaluations',...(hasAccount?{account:'My account'}:{})}).map(([key,text])=>
        <Link key={key} to={pathFor(key)} aria-current={key===view ? 'page' : undefined}
          onClick={()=>setCopyMessage('')}>{text}</Link>)}
    </nav>
    {signedMember && <Beat member={signedMember} name={names[signedMember]} season={session.season}
      dashboard={dashboard.data} announcement={announcement}/>}
    {clubhouse ? <div className="clubhouse-actions">
      <Link className="panel" to="/members/evaluations"><h2>My evaluations</h2><p>Open a scorecard and publish your analysis.</p></Link>
      <Link className="panel" to="/members/edit"><h2>My rankings</h2><p>Build and publish your own list.</p></Link>
      <Link className="panel" to="/members/consensus"><h2>BH Consensus</h2><p>See how both lists come together.</p></Link>
    </div> : evaluating ? <MemberEvaluations bands={bands} dashboard={dashboard.data} onSaved={published=>{
      setRefresh(value=>value+1)
      setAnnouncement(published ? 'Evaluation published. That one’s on the board.' : 'Draft saved. You can pick it up on another device.')
    }}/> : account && signedMember ? <>
      {dashboard.data ? <MemberAppearance member={signedMember} dashboard={dashboard.data}/> : <Status error={dashboard.error}/>}
      {session.user==='jaylon' && session.role==='admin' && <KyleAccount/>}
    </> : editing ? <PersonalRankings bands={bands} publishEnabled/> : <>
      <div className="filters">
        <Select name="Ranking list" value={format} options={{custom:'Custom list',...Object.fromEntries((formats.data || []).map(item=>[item.id,item.title]))}}
          onChange={value=>{setCopyMessage('');setParams(value==='custom' ? {} : {format:value})}}/>
        {!consensus && <button className="button dark" type="button" onClick={copyLink}>Copy rankings link</button>}
        {copyMessage && <span role="status">{copyMessage}</span>}
      </div>
      {!lists.data ? <Status error={lists.error}/> : consensus ? <Consensus lists={lists.data} bands={bands} names={names}/>
        : <PublishedScores list={lists.data[member]} name={names[member]} own={member===ownMember} bands={bands}/>}
    </>}
  </div>
}

function PublishedScores({list,name,own,bands}: {list:Published|undefined;name:string;own:boolean;bands:Band[]}) {
  if (!list) return <State title={name+' hasn’t published this list yet.'}>
    {own && <Link to="/members/edit">Edit my scores</Link>}
  </State>
  return <section aria-label="Published scores">
    <h2 className="member-list-title">{list.title}</h2>
    <ol className="member-score-list">
      {list.entries.map((entry,index)=>{
        const band = bands.find(item=>item.id===entry.band)
        return <li className="panel member-score" key={entry.band}>
          <div className="member-score-head"><span>{index+1}</span>{band && <Crest band={band}/>}
            <h3>{band?.name || entry.band}</h3><strong>{entry.average===null ? 'Unscored' : score(entry.average)+' / 10'}</strong></div>
          {entry.reasoning && <p>{entry.reasoning}</p>}
          <details><summary>Category scores</summary>
            {list.phases.length ? list.phases.map(phase=><div key={phase.id}><h4>{phase.name}</h4>
              <Marks scores={entry.phase_scores?.[phase.id] || {}}/></div>) : <Marks scores={entry.scores}/>}
          </details>
        </li>
      })}
    </ol>
  </section>
}

function Marks({scores}: {scores:Entry['scores']}) {
  const values = Object.entries(scores).filter(([,value])=>value!==null)
  return values.length ? <dl className="member-marks">{values.map(([key,value])=>
    <div key={key}><dt>{label(key)}</dt><dd>{score(value)}</dd></div>)}</dl> : <p>No category scores entered.</p>
}

function Consensus({lists,bands,names}: {lists:PublishedLists;bands:Band[];names:typeof defaultNames}) {
  const {jaylon,kyle} = lists
  if (!jaylon || !kyle) return <State title="Waiting for both members">
    {names.jaylon} and {names.kyle} each publish a list in this format to create the consensus.
  </State>
  if ((jaylon.rubric!==kyle.rubric && !jaylon.phases.length) || JSON.stringify(jaylon.phases)!==JSON.stringify(kyle.phases)) {
    return <State title="Choose the same scoring rubric">Both published lists need the same scorecard to be combined.</State>
  }
  const rows = jaylon.entries.flatMap(entry=>{
    const other = kyle.entries.find(item=>item.band===entry.band)
    return entry.average==null || other?.average==null ? [] : [{band:entry.band,jaylon:entry.average,kyle:other.average,
      average:(entry.average+other.average)/2}]
  }).sort((first,second)=>second.average-first.average || first.band.localeCompare(second.band))
  return rows.length ? <div className="table-wrap"><table>
    <caption className="sr-only">Equal-weight average of Jaylon and Kyle’s scores for bands they both scored</caption>
    <thead><tr><th scope="col">Rank</th><th scope="col">Band</th><th scope="col">{names.jaylon}</th><th scope="col">{names.kyle}</th><th scope="col">BH score / 10</th></tr></thead>
    <tbody>{rows.map((row,index)=><tr key={row.band}><td>{index+1}</td>
      <th scope="row">{bands.find(band=>band.id===row.band)?.name || row.band}</th>
      <td>{score(row.jaylon)}</td><td>{score(row.kyle)}</td><td><strong>{score(row.average)}</strong></td></tr>)}</tbody>
  </table></div> : <State title="Waiting for a band you both scored"/>
}

function KyleAccount() {
  const [passcode,setPasscode] = useState('')
  const resetLink = passcode ? window.location.origin+'/members#reset='+passcode+'&member=kyle' : ''
  const shared = window.location.protocol==='https:'
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  const [showInviteText,setShowInviteText] = useState(false)
  const inviteText = 'Hey Kyle, I’m sharing Beyond Halftime with you. Use this one-time link to set up your account so you can see my rankings and build your own. The link expires in 15 minutes.\n\n' + resetLink

  async function issue() {
    setBusy(true)
    setMessage('')
    setPasscode('')
    setShowInviteText(false)
    try {
      const result = await request<{code:string}>('/members/kyle/reset',{method:'POST'})
      setPasscode(result.code)
    } catch (err) {
      setMessage((err as Error).message)
    } finally {setBusy(false)}
  }
  async function copy(includeMessage: boolean) {
    try {
      await navigator.clipboard.writeText(includeMessage ? inviteText : resetLink)
      setMessage(includeMessage ? 'Invite message copied.' : 'Setup link copied.')
    } catch {
      setShowInviteText(includeMessage)
      setMessage(includeMessage ? 'Select and copy the invite message below.' : 'Select and copy the setup link above.')
    }
  }
  return <section className="panel member-account">
    <h2>Kyle’s account</h2>
    <p>Create a one-time passcode or link for Kyle to set his own password. It expires in 15 minutes.</p>
    <button type="button" className="button dark" onClick={issue} disabled={busy}>Generate setup or reset link</button>
    {passcode && <div className="member-reset-link">
      <label className="field"><span>One-time passcode</span><input readOnly value={passcode} onFocus={event=>event.target.select()}/></label>
      {!shared && <p>Share this code with Kyle so he can enter it on the private HTTPS site. The link generated here opens only on this laptop.</p>}
    </div>}
    {resetLink && <div className="member-reset-link">
      <label className="field"><span>One-time link</span><input readOnly value={resetLink} onFocus={event=>event.target.select()}/></label>
      <button type="button" className="button profile-secondary" onClick={() => copy(false)}>Copy setup link</button>
      <button type="button" className="button gold" onClick={() => copy(true)}>Copy invite message</button>
    </div>}
    {message && <p role="status">{message}</p>}
    {showInviteText && <label className="field"><span>Invite message</span>
      <textarea readOnly value={inviteText} onFocus={event => event.target.select()}/>
    </label>}
  </section>
}
