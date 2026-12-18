import { ChevronDown, ChevronUp, CircleCheck, ClipboardList, MessageCircle, RadioTower } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BeatCharacter } from './beat-character'
import { KINDS, request, useApi, type Ranking } from './api'
import { filmClips, filmSeason } from './film-room'
import { profiles, type MemberId } from './member-sign-in'

export type Dashboard = {
  drafts: number[]
  published_count: number
  latest_publish: string | null
  ranked_bands: number
  initials: string | null
}

export function Beat({member, name, season, dashboard, announcement}: {
  member: MemberId; name: string; season: number; dashboard?: Dashboard; announcement: string
}) {
  const messageId = useId()
  const preference = 'bh:beat-collapsed:' + member
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(preference) === 'true')
  const rankings = useApi<Ranking>(collapsed ? null : '/rankings?season=' + season + '&perspective=' + member)
  const biggestMove = rankings.data?.rows
    .filter(row => row.movement)
    .sort((first, second) => Math.abs(second.movement!) - Math.abs(first.movement!))[0]
  const recommendation = season === filmSeason ? filmClips[0] : undefined
  const greeting = member === 'jaylon' ? 'Ready to set the standard?' : 'Let’s get into the numbers.'
  const draftCount = dashboard?.drafts.length ?? 0

  function toggle() {
    localStorage.setItem(preference, String(!collapsed))
    setCollapsed(!collapsed)
  }

  return <section className="beat-panel" aria-label="BEAT, Beyond Halftime assistant">
    <div className="beat-top">
      <div className="beat-label"><RadioTower size={15} aria-hidden="true"/> BEAT <span>Field assistant</span></div>
      <button type="button" className="beat-toggle" onClick={toggle} aria-expanded={!collapsed} aria-controls={messageId}>
        {collapsed ? 'Show BEAT' : 'Hide BEAT'} {collapsed ? <ChevronDown size={16}/> : <ChevronUp size={16}/>}
      </button>
    </div>
    <div className="beat-content" id={messageId} hidden={collapsed}>
      {!collapsed && <BeatCharacter mood={announcement.startsWith('Evaluation published') ? 'celebrating' : announcement ? 'happy' : 'idle'}/>}
      <div className="beat-message">
        <h2>Welcome back, {name}. <span>{greeting}</span></h2>
        {announcement ? <p className="beat-celebration" role="status"><CircleCheck size={17} aria-hidden="true"/>{announcement}</p> :
          dashboard ? <p>{draftCount
            ? 'You have ' + draftCount + (draftCount === 1 ? ' evaluation draft' : ' evaluation drafts') + ' waiting for the next pass.'
            : 'Your draft queue is clear. Let’s get another performance on the board.'}</p> :
          <p>Check your evaluations, rankings, and Film Room footage from here.</p>}
        {dashboard && <dl className="beat-summary">
          <div><dt>Drafts</dt><dd>{draftCount}</dd></div>
          <div><dt>Evaluations published</dt><dd>{dashboard.published_count}</dd></div>
          <div><dt>Bands on my list</dt><dd>{dashboard.ranked_bands}</dd></div>
        </dl>}
        {biggestMove && <p className="beat-context">{biggestMove.band.name} moved {biggestMove.movement! > 0 ? 'up ' : 'down '}{Math.abs(biggestMove.movement!)} in your rankings.</p>}
        {recommendation && !draftCount && <p className="beat-context">Film Room pick · {recommendation.title} · {KINDS[recommendation.kind]}</p>}
        <div className="beat-member-actions">
          <Link className="beat-link" to={draftCount ? "/members/evaluations?performance=" + dashboard?.drafts[0] : "/members/evaluations"}><ClipboardList size={16} aria-hidden="true"/> {draftCount ? 'Resume an evaluation' : 'Open my evaluations'}</Link>
          <Link className="beat-link" to="/beat"><MessageCircle size={16} aria-hidden="true"/> Talk to BEAT</Link>
        </div>
      </div>
    </div>
  </section>
}

export function MemberAppearance({member, dashboard}: {member: MemberId; dashboard: Dashboard}) {
  const [initials, setInitials] = useState(dashboard.initials ?? '')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const profile = profiles[member]
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setNotice('')
    setError('')
    try {
      await request('/members/appearance', {method: 'PUT', body: {initials: initials.trim() || null}})
      setNotice('Profile initials saved.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }
  return <section className="panel local-member-gate">
    <div className="clubhouse-profile-title" data-accent={profile.accent}>
      <span className="clubhouse-avatar" aria-hidden="true">{initials.trim().toUpperCase() || profile.initials}</span>
      <div><h2>Profile tile</h2><p>Choose up to three letters or numbers for your avatar.</p></div>
    </div>
    <form className="member-login login" onSubmit={save}>
      <label className="field"><span>Profile initials</span>
        <input value={initials} placeholder={profile.initials} maxLength={3} pattern="[A-Za-z0-9]{1,3}" onChange={event => setInitials(event.target.value)}/>
      </label>
      <button type="submit" className="button dark" disabled={saving}>Save initials</button>
      {notice && <p role="status">{notice}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  </section>
}
