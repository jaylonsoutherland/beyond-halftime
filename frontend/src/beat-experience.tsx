import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown, Send, Trash2 } from 'lucide-react'
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { request } from './api'
import { answerBeat, type BeatKnowledge, type BeatSource } from './beat-answers'
import { BeatCharacter, type BeatMood } from './beat-character'
import type { BeatContext } from './beat-dialogue'

type Exchange = {id: number; who: 'visitor' | 'beat'; text: string; sources?: BeatSource[]}
type BeatConversation = {
  messages: Exchange[]
  greeting: string
  waiting: boolean
  mood: BeatMood
  send: (text: string) => void
  clear: () => void
}

const Conversation = createContext<BeatConversation | null>(null)
const historyLimit = 40

export function BeatConversationProvider({knowledge, children}: {knowledge: Omit<BeatKnowledge,'read'>; children: ReactNode}) {
  // The provider is keyed to the signed-in identity. Memory is kept only for this visit.
  const [messages,setMessages] = useState<Exchange[]>([])
  const [waiting,setWaiting] = useState(false)
  const [mood,setMood] = useState<BeatMood>('idle')
  const context = useRef<BeatContext>({})
  const current = useRef<AbortController | null>(null)
  const counter = useRef(0)
  const greeting = knowledge.member
    ? 'Good to see you, ' + knowledge.member.name + '. What are we listening for today?'
    : 'From the tunnel to the stands. Ask me about a band, a ranking, or something you heard.'

  useEffect(() => () => current.current?.abort(), [])

  function add(exchange: Exchange) {
    setMessages(previous => [...previous,exchange].slice(-historyLimit))
  }

  async function send(text: string) {
    const message = text.trim()
    if (!message || current.current) return
    const controller = new AbortController()
    current.current = controller
    const read = <T,>(path: string) => request<T>(path, {signal:controller.signal})
    add({id:++counter.current, who:'visitor', text:message})
    setWaiting(true)
    setMood('thinking')
    try {
      const bands = knowledge.bands.length ? knowledge.bands : await read<BeatKnowledge['bands']>('/bands')
      const paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300
      const [response] = await Promise.all([
        answerBeat(message, context.current, {...knowledge, bands, read}, counter.current),
        new Promise(resolve => window.setTimeout(resolve, paused)),
      ])
      if (controller.signal.aborted) return
      context.current = response.context
      add({id:++counter.current, who:'beat', text:response.text, sources:response.sources})
      setMood(response.mood)
    } catch {
      if (controller.signal.aborted) return
      add({id:++counter.current, who:'beat', text:'I couldn’t read those records just now. Ask me again in a moment.'})
      setMood('confused')
    } finally {
      if (current.current === controller) {
        current.current = null
        setWaiting(false)
      }
    }
  }

  function clear() {
    current.current?.abort()
    current.current = null
    context.current = {}
    setMessages([])
    setMood('idle')
    setWaiting(false)
  }

  return <Conversation.Provider value={{messages,greeting,waiting,mood,send,clear}}>{children}</Conversation.Provider>
}

function SourceLink({link}: {link: BeatSource}) {
  if (/^https:\/\//i.test(link.href)) {
    return <a href={link.href} target="_blank" rel="noreferrer">{link.label}<ArrowUpRight size={14} aria-hidden="true"/></a>
  }
  if (!/^\/(?!\/)/.test(link.href)) return null
  return <Link to={link.href}>{link.label}<ArrowRight size={14} aria-hidden="true"/></Link>
}

function BeatStage({inline=false}: {inline?: boolean}) {
  const conversation = useContext(Conversation)
  const [input,setInput] = useState('')
  const [focused,setFocused] = useState(false)
  const [resting,setResting] = useState(false)
  const field = useId()
  const composer = useRef<HTMLTextAreaElement>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const isWaiting = conversation?.waiting === true
  const messages = conversation?.messages
  const newest = messages?.at(-1)?.id

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight
  }, [newest,isWaiting])

  useEffect(() => {
    if (focused || isWaiting || input) return
    const timeout = window.setTimeout(() => setResting(true), 55000)
    return () => window.clearTimeout(timeout)
  }, [focused,input,isWaiting,newest])

  if (!conversation || !messages) return null
  const currentMood = conversation.mood
  const mood = isWaiting ? 'thinking' : focused && input ? 'listening' : resting ? 'sleeping' : currentMood

  function send() {
    if (!input.trim() || isWaiting || !conversation) return
    conversation.send(input)
    setInput('')
    setResting(false)
  }

  return <section className="beat-stage" aria-label="BEAT assistant">
    <div className="beat-theater">
      <BeatCharacter mood={mood}/>
      <div className="beat-theater-caption">
        <h2>BEAT</h2>
        <p>Band Evaluation and Analytics Technology</p>
      </div>
    </div>
    <div className="beat-console">
      <header className="beat-console-header">
        <div><h2>Talk to BEAT</h2><p>Answers use Beyond Halftime’s records and local conversation rules.</p></div>
        <div className="beat-console-tools">
          {inline && <Link to="/beat" className="beat-expand">Open full view <ArrowUpRight size={16} aria-hidden="true"/></Link>}
          {(messages.length > 0 || isWaiting) && <button className="beat-clear" type="button" onClick={() => {
            conversation.clear()
            setInput('')
            setResting(false)
            composer.current?.focus()
          }} aria-label="Clear conversation" title="Clear conversation"><Trash2 size={16}/></button>}
        </div>
      </header>
      <div ref={transcript} className="beat-transcript" role="log" aria-label="Conversation with BEAT" aria-live="polite" tabIndex={0}>
        <article className="beat-turn" data-who="beat"><strong>BEAT</strong><p>{conversation.greeting}</p></article>
        {messages.map(item => <article className="beat-turn" key={item.id} data-who={item.who}>
          <strong>{item.who === 'beat' ? 'BEAT' : 'You'}</strong>
          <p>{item.text}</p>
          {item.sources?.length ? <div className="beat-sources">{item.sources.map((link,index) =>
            <SourceLink key={link.href + index} link={link}/>)}</div> : null}
        </article>)}
        {isWaiting && <div className="beat-thinking"><span aria-hidden="true"><i/><i/><i/></span> BEAT is thinking</div>}
      </div>
      <form className="beat-composer" onSubmit={event => {event.preventDefault();send()}}>
        <label htmlFor={field} className="sr-only">Ask BEAT</label>
        <textarea id={field} ref={composer} rows={1} maxLength={360} value={input}
          placeholder="Ask about a band, a score, or a clip"
          onFocus={() => {setFocused(true);setResting(false)}} onBlur={() => setFocused(false)}
          onChange={event => setInput(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              send()
            }
          }}/>
        <button type="submit" aria-label="Send message" disabled={!input.trim() || isWaiting}><Send size={19} aria-hidden="true"/></button>
      </form>
    </div>
  </section>
}

export function BeatGuide() {
  const [open,setOpen] = useState(false)
  return <details className="beat-guide" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>
      <span className="beat-guide-mark"><BeatCharacter miniature mood={open ? 'idle' : 'sleeping'}/></span>
      <span className="beat-guide-title"><strong>Meet BEAT</strong><span>Marching band talk and analysis</span></span>
      <ChevronDown size={19} className="beat-guide-chevron" aria-hidden="true"/>
    </summary>
    {open && <BeatStage inline/>}
  </details>
}

export function BeatPage() {
  return <div className="shell page beat-page">
    <Link to="/" className="beat-back"><ArrowDownRight size={16} aria-hidden="true"/> Back to Beyond Halftime</Link>
    <h1 className="sr-only">Meet BEAT</h1>
    <BeatStage/>
  </div>
}
