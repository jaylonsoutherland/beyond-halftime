import { BeatConversationProvider, BeatPage } from './beat-experience'
import { HalftimeTicker } from './halftime-ticker'
import { GameDayReplay } from './game-day'
import { StadiumSoundtrack } from './stadium-soundtrack'
import { initializeTheme, ThemeControl } from './theme'
import { Conferences, ConferenceRoster } from './conferences'
import { useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { ArrowUpRight, LockKeyhole, LogOut, Menu, UsersRound, X } from 'lucide-react'
import { Home, Directory, Rankings, External, ProfilePage, Library, Compare, Methodology } from './public'
import { Members, isMember } from './members'
import { LocalMemberGate } from './local-member-gate'
import { MemberSignIn, type MemberId } from './member-sign-in'
import { request, useApi, type Band, type Publication, type Session } from './api'
import { Brand, State } from './ui'
import '@fontsource-variable/dm-sans'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import './design-tokens.css'
import './style.css'
import './theme.css'
import './editorial.css'
import './clubhouse.css'
import './beat.css'

const nav = [
  ['/', 'Home'],
  ['/rankings', 'Rankings'],
  ['/conferences', 'Conferences'],
  ['/bands', 'Band Directory'],
  ['/performances', 'Performances'],
  ['/compare', 'Compare'],
  ['/external', 'ESPN BOTY'],
  ['/methodology', 'Methodology'],
]

function Frame({children, session, passwordMode, onLogout}: {
  children: ReactNode
  session: Session
  passwordMode: boolean
  onLogout: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const {pathname, hash} = useLocation()
  const navigation = useNavigationType()

  // Scroll to the top for a new page. The browser handles anchors and back navigation.
  useEffect(() => {
    if (navigation === 'PUSH' && !hash) {
      window.scrollTo({top: 0, behavior: 'instant'})
    }
  }, [pathname])

  const accountAction = passwordMode ? 'Sign out' : 'Lock workspace'

  return <div className="site-frame">
    <a className="skip" href="#main">Skip to content</a>
    <header className="masthead">
      <div className="shell masthead-inner">
        <Brand stadium/>
        <nav className={menuOpen ? 'open' : ''} aria-label="Main navigation">
          {nav.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenuOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="account-actions">
          <ThemeControl/>
          {isMember(session) && (
            <Link className="member-link" to="/members" aria-label="Members only"
              onClick={() => setMenuOpen(false)}>
              <span className="member-caption">Members<span className="member-caption-full"> only</span></span>
              <UsersRound size={17} className="member-icon" aria-hidden="true"/>
              <ArrowUpRight size={15} className="member-arrow"/>
            </Link>
          )}
          <button className="sign-out" aria-label={accountAction} title={accountAction} onClick={onLogout}>
            <span className="account-action-caption">{accountAction}</span>
            {passwordMode
              ? <LogOut className="account-action-icon" size={17}/>
              : <LockKeyhole className="account-action-icon" size={17}/>}
          </button>
        </div>
        <button className="menu-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X/> : <Menu/>}
        </button>
      </div>
    </header>
    {/* Keep Radio mounted across page changes and reset only the routed content. */}
    <StadiumSoundtrack/>
    <main id="main" tabIndex={-1}>
      <div className="route-content" key={pathname}>{children}</div>
    </main>
    <HalftimeTicker season={session.season}/>
  </div>
}

function App({session, passwordMode, onLogout, memberAccounts, onSignIn}: {
  session: Session
  passwordMode: boolean
  onLogout: () => void
  memberAccounts: boolean
  onSignIn: (session: Session) => void
}) {
  const bands = useApi<Band[]>('/bands')
  const publications = useApi<Publication[]>('/external')
  const season = session.season
  const all = bands.data || []
  const external = publications.data || []
  const signedIntoMemberAccount = memberAccounts && isMember(session) && session.user !== '@local-owner'

  const member = session.user === 'jaylon' || session.user === 'kyle' ? {
    id: session.user, name: session.member_names?.[session.user] || (session.user === 'jaylon' ? 'Jaylon' : 'Kyle'),
  } as const : undefined

  return <BeatConversationProvider key={session.user} knowledge={{bands:all, publications:publications.data, season, member}}>
  <Frame session={session} passwordMode={passwordMode || signedIntoMemberAccount} onLogout={onLogout}>
    <Routes>
      <Route path="/" element={<Home member={isMember(session)} bands={all} publications={external} season={season} error={bands.error || publications.error} loading={!bands.data || !publications.data}/>}/>
      <Route path="/beat" element={<BeatPage/>}/>
      <Route path="/rankings" element={<Rankings season={season} bands={all}/>}/>
      <Route path="/conferences" element={<Conferences/>}/>
      <Route path="/conferences/:conference" element={<ConferenceRoster bands={all} loading={!bands.data} error={bands.error}/>}/>
      <Route path="/bands" element={<Directory bands={all} loading={!bands.data} error={bands.error}/>}/>
      <Route path="/bands/:id" element={<ProfilePage season={season}/>}/>
      <Route path="/performances" element={<Library bands={all}/>}/>
      <Route path="/performances/game-day/:id" element={<GameDayReplay session={session}/>}/>
      <Route path="/compare" element={<Compare bands={all} season={season}/>}/>
      <Route path="/external" element={<External bands={all} publications={external} season={season} loading={!publications.data} error={publications.error}/>}/>
      <Route path="/methodology" element={<Methodology/>}/>
      <Route path="/members" element={memberAccounts && session.user==='@local-owner'
        ? <LocalMemberGate onSignIn={onSignIn}/> : <Navigate to="/members/clubhouse" replace/>}/>
      <Route path="/members/:view" element={memberAccounts && session.user==='@local-owner'
        ? <LocalMemberGate onSignIn={onSignIn}/> : <Members bands={all} session={session} passwordMode={memberAccounts}/>}/>
      <Route path="/studio/*" element={<Navigate to="/members/jaylon" replace/>}/>
      <Route path="*" element={<div className="shell page"><State title="Page not found"><Link to="/">Return home</Link></State></div>}/>
    </Routes>
  </Frame>
  </BeatConversationProvider>
}

function PrivateApp() {
  const [session,setSession] = useState<Session|null|undefined>(undefined)
  const [error,setError] = useState('')
  const [resetCode,setResetCode] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('reset') || '')
  const [invitedMember] = useState<MemberId>(() =>
    new URLSearchParams(window.location.hash.slice(1)).get('member') === 'jaylon' ? 'jaylon' : 'kyle')
  const {pathname} = useLocation()
  const navigate = useNavigate()
  const access = useApi<{password_sign_in:boolean;local_member_login:boolean}>('/health')
  const passwordMode = access.data?.password_sign_in === true
  const memberAccounts = passwordMode || access.data?.local_member_login === true
  const memberPath = pathname==='/members' || pathname.startsWith('/members/')
  function signedIn(next: Session) {
    setResetCode('')
    setSession(next)
    setError('')
    if (passwordMode && pathname === '/') navigate('/members/clubhouse', {replace:true})
  }
  useEffect(()=>{
    const controller = new AbortController()
    const code = new URLSearchParams(window.location.hash.slice(1)).get('launch')
    // Keep one-time codes out of the address bar after reading them.
    if (code || window.location.hash.startsWith('#reset=')) {
      history.replaceState(history.state, '', window.location.pathname + window.location.search)
    }
    async function openWorkspace() {
      if (code) {
        try {
          setSession(await request<Session>('/auth/launch',{method:'POST',body:{code},signal:controller.signal}))
          return
        } catch (err) {
          if (controller.signal.aborted) return
          setError((err as Error).message)
        }
      }
      try {setSession(await request<Session>('/auth/session',{signal:controller.signal}))}
      catch {if (!controller.signal.aborted) setSession(null)}
    }
    void openWorkspace()
    const expire = () => {setSession(null);setError('Workspace access expired.')}
    window.addEventListener('bh:expired',expire)
    return ()=>{controller.abort();window.removeEventListener('bh:expired',expire)}
  },[])
  async function logout() {
    try {await request('/auth/session',{method:'DELETE'});setSession(null);setError('')}
    catch {
      try {await request<Session>('/auth/session');window.alert('Could not lock the workspace. Try again.')}
      catch {setSession(null)}
    }
  }
  const showMemberSignIn = passwordMode || (memberAccounts && (memberPath || Boolean(resetCode)))
  if(session && !resetCode) return <App session={session} passwordMode={passwordMode} memberAccounts={memberAccounts} onSignIn={signedIn} onLogout={logout}/>
  return <main className="private-gate"><section className={'private-entry'+(showMemberSignIn ? ' clubhouse-entry' : '')}>
    <Brand stadium/><div className="private-divider"/><span className="eyebrow"><i/> PRIVATE WORKSPACE</span>
    <h1>{showMemberSignIn ? "Members only" : "Beyond Halftime"}</h1>
    {session===undefined || (!access.data && !access.error) ? <p role="status">Opening your workspace…</p> : showMemberSignIn ?
      <MemberSignIn initialResetCode={resetCode} invitedMember={invitedMember} onSignIn={signedIn} onReset={()=>{setResetCode('');setSession(null)}}/> : <>
      {error && <p role="alert" className="form-error">{error}</p>}
      <p>Run <code>{'.\\scripts\\start.ps1'}</code> in PowerShell to open the site automatically. If it’s already running, press Ctrl+C in that terminal first.</p>
    </>}
  </section></main>
}

initializeTheme()
createRoot(document.getElementById('root')!).render(<BrowserRouter><PrivateApp/></BrowserRouter>)
