import { MemberSignIn } from './member-sign-in'
import { type Session } from './api'
import { Title } from './ui'

export function LocalMemberGate({onSignIn}: {onSignIn: (session: Session) => void}) {
  return <div className="shell page">
    <Title tag="Beyond Halftime" title="Members only"/>
    <div className="panel local-member-gate clubhouse-entry">
      <MemberSignIn initialResetCode="" localOwner onSignIn={onSignIn} onReset={()=>{}}/>
    </div>
  </div>
}
