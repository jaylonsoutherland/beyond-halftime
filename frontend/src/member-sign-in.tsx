import { ArrowLeft, ArrowRight, KeyRound, LockKeyhole } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { request, useApi, type Session } from './api'

export type MemberId = 'jaylon' | 'kyle'
export const profiles = {
  jaylon: {name: 'Jaylon', initials: 'JS', accent: 'gold'},
  kyle: {name: 'Kyle', initials: 'KR', accent: 'silver'},
} as const

export function MemberSignIn({initialResetCode, invitedMember = 'kyle', localOwner = false, onSignIn, onReset}: {
  initialResetCode: string
  invitedMember?: MemberId
  localOwner?: boolean
  onSignIn: (session: Session) => void
  onReset: () => void
}) {
  const initials = useApi<Partial<Record<MemberId, string>>>('/auth/profiles')
  const [member, setMember] = useState<MemberId | null>(initialResetCode ? invitedMember : null)
  const [setup, setSetup] = useState(Boolean(initialResetCode))
  const [code, setCode] = useState(initialResetCode)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const shouldFocus = useRef(false)
  const profile = member ? profiles[member] : null

  useEffect(() => {
    if (shouldFocus.current) heading.current?.focus()
    shouldFocus.current = false
  }, [member, setup])

  function choose(next: MemberId | null) {
    shouldFocus.current = true
    setMember(next)
    setSetup(false)
    setCode('')
    setNotice('')
    setError('')
    if (initialResetCode) onReset()
  }

  function changeMode() {
    shouldFocus.current = true
    setSetup(!setup)
    setError('')
    setNotice('')
  }

  async function issueLocalPasscode() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await request<{code: string}>('/members/jaylon/reset', {method: 'POST'})
      setCode(result.code)
      shouldFocus.current = true
      setSetup(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!member) return
    const fields = new FormData(event.currentTarget)
    const password = fields.get('password')
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (setup) {
        if (password !== fields.get('confirmation')) throw new Error('Enter the same password in both fields.')
        await request('/auth/reset', {method: 'POST', body: {member, code, password}})
        setCode('')
        shouldFocus.current = true
        setSetup(false)
        setNotice('Password saved. Sign in to enter the clubhouse.')
        onReset()
      } else {
        const session = await request<Session>('/auth/login', {method: 'POST', body: {
          username: member, password, remember: fields.has('remember'),
        }})
        onSignIn(session)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!member || !profile) return <section className="clubhouse-stage" aria-labelledby="profile-picker-title">
    <h2 id="profile-picker-title" ref={heading} tabIndex={-1}>Who’s on the field today?</h2>
    <p>Choose your analyst profile to enter Members Only.</p>
    <div className="clubhouse-tiles">
      {(Object.keys(profiles) as MemberId[]).map(id => (
        <button type="button" className="clubhouse-tile" data-accent={profiles[id].accent} key={id} onClick={() => choose(id)}>
          <span className="clubhouse-avatar" aria-hidden="true">{initials.data?.[id] || profiles[id].initials}</span>
          <strong>{profiles[id].name}</strong>
          <ArrowRight size={19} aria-hidden="true"/>
        </button>
      ))}
    </div>
  </section>

  return <section className="clubhouse-stage" aria-labelledby="profile-signin-title" key={member}>
    <button className="clubhouse-back" type="button" onClick={() => choose(null)} disabled={busy}>
      <ArrowLeft size={16} aria-hidden="true"/> Switch profile
    </button>
    <div className="clubhouse-profile-title" data-accent={profile.accent}>
      <span className="clubhouse-avatar" aria-hidden="true">{initials.data?.[member] || profile.initials}</span>
      <div><h2 id="profile-signin-title" ref={heading} tabIndex={-1}>{setup ? 'Set up ' + profile.name : 'Sign in as ' + profile.name}</h2>
        <p>{setup ? 'Use your Beyond Halftime passcode to set a password.' : 'Enter your password to enter the clubhouse.'}</p></div>
    </div>
    <form className="login member-login" onSubmit={submit} key={setup ? 'setup' : 'sign-in'}>
      <input type="hidden" name="username" value={member} autoComplete="username"/>
      {setup && <label className="field"><span>Beyond Halftime passcode</span>
        <input name="code" value={code} onChange={event => setCode(event.target.value)} autoComplete="off" required maxLength={46}/>
      </label>}
      <label className="field"><span>{setup ? 'New password' : 'Password'}</span>
        <input name="password" type="password" autoComplete={setup ? 'new-password' : 'current-password'} required minLength={setup ? 12 : undefined} maxLength={256}/>
      </label>
      {setup ? <label className="field"><span>Confirm password</span>
        <input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={256}/>
      </label> : <label className="check"><input type="checkbox" name="remember" defaultChecked/> Remember me on this device</label>}
      <button className="button gold" disabled={busy} type="submit">
        {setup ? <KeyRound size={16} aria-hidden="true"/> : <LockKeyhole size={16} aria-hidden="true"/>}
        {setup ? 'Set password' : 'Sign in'}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </form>
    <div className="member-login-options">
      <button className="member-login-switch" type="button" disabled={busy} onClick={changeMode}>
        {setup ? 'Back to sign-in' : 'Use a setup passcode'}
      </button>
      {!setup && localOwner && member === 'jaylon' &&
        <button className="member-login-switch" type="button" disabled={busy} onClick={issueLocalPasscode}>Generate my passcode</button>}
    </div>
  </section>
}
