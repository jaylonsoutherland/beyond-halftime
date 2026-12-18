import { schoolAccent } from './school-accents'
import { useState, type FormEvent } from 'react'
import { Plus, Swords, X } from 'lucide-react'
import { request, useApi, type Band } from './api'
import { Crest, Select, Status } from './ui'

const battleTypes = {band:'Full band',percussion:'Percussion / drumline',brass:'Brass',woodwinds:'Woodwinds'}
type BattleType = keyof typeof battleTypes
type Battle = {kind:BattleType;first:string;second:string;notes:string}
type Wishlist = {revision:number;entries:Battle[]}
// Both school orders identify the same matchup within a battle type.
const matchup = (item:Battle) => [item.kind,...[item.first,item.second].sort()].join(':')

export function BattleWishlist({bands}: {bands:Band[]}) {
  const loaded = useApi<Wishlist>('/my-battles')
  return <section className="personal-rankings" id="battle-wishlist" aria-labelledby="battle-wishlist-title">
    <div className="personal-rankings-heading">
      <span className="personal-rankings-icon"><Swords size={27}/></span>
      <div><h2 id="battle-wishlist-title">Battles we want to see</h2><p>Save your dream matchups and what you’d want to hear from each side.</p></div>
    </div>
    {loaded.data ? <WishlistEditor bands={bands} saved={loaded.data}/> : <Status error={loaded.error}/>}
  </section>
}

function WishlistEditor({bands,saved}: {bands:Band[];saved:Wishlist}) {
  const [list,setList] = useState(saved)
  const [kind,setKind] = useState<BattleType>('band')
  const [first,setFirst] = useState('')
  const [second,setSecond] = useState('')
  const [notice,setNotice] = useState<{text:string;error?:boolean}|null>(null)
  const [pending,setPending] = useState(false)
  const activeBands = bands.filter(band=>band.status==='active')
  function choices(exclude:string) {
    return {'':'Select a school',...Object.fromEntries(activeBands
      .filter(band=>band.id!==exclude).map(band=>[band.id,band.name]))}
  }
  function add() {
    const entry = {kind,first,second,notes:''}
    if (!first || !second || first===second) return
    if (list.entries.some(item=>matchup(item)===matchup(entry))) {
      setNotice({text:'That matchup is already on your list for this battle type.',error:true})
      return
    }
    setList({...list,entries:[...list.entries,entry]})
    setFirst('')
    setSecond('')
    setNotice(null)
  }
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setNotice(null)
    try {
      setList(await request<Wishlist>('/my-battles',{method:'PUT',body:list}))
      setNotice({text:'Battle wishlist saved.'})
    } catch(err) {setNotice({text:(err as Error).message,error:true})}
    finally {setPending(false)}
  }
  return <form className="personal-rankings-form" onSubmit={save}>
    <fieldset className="personal-settings" disabled={pending}>
      <Select name="Battle type" value={kind} options={battleTypes} onChange={value=>setKind(value as BattleType)}/>
      <Select name="First school" value={first} options={choices(second)} onChange={setFirst}/>
      <Select name="Second school" value={second} options={choices(first)} onChange={setSecond}/>
      <button type="button" className="button dark" disabled={!first||!second||list.entries.length>=100} onClick={add}><Plus size={16}/> Add matchup</button>
    </fieldset>
    <div className="battle-entries">{list.entries.map((entry,index)=>{
      const sideA = bands.find(band=>band.id===entry.first)
      const sideB = bands.find(band=>band.id===entry.second)
      return <article className="battle-entry" key={matchup(entry)}>
        <div className="battle-entry-head">
          <span className="micro">{battleTypes[entry.kind]}</span>
          <button type="button" className="battle-remove" disabled={pending} aria-label={'Remove matchup between '+(sideA?.name||entry.first)+' and '+(sideB?.name||entry.second)} onClick={()=>{
            setList({...list,entries:list.entries.filter((_,i)=>i!==index)});setNotice(null)
          }}><X size={17}/></button>
        </div>
        <h3 className="battle-faceoff">
          <BattleSide band={sideA} id={entry.first}/>
          <span className="battle-vs">vs.</span>
          <BattleSide band={sideB} id={entry.second}/>
        </h3>
        <label className="field"><span>What would make this matchup worth watching?</span>
          <textarea rows={3} maxLength={3000} value={entry.notes} disabled={pending} onChange={event=>{
            setList({...list,entries:list.entries.map((item,i)=>i===index ? {...item,notes:event.target.value}:item)})
            setNotice(null)
          }}/></label>
      </article>
    })}</div>
    {!list.entries.length && <p className="personal-empty">Choose two schools to add your first matchup.</p>}
    <div className="personal-save"><button className="button gold" type="submit" disabled={pending}>{pending?'Saving…':'Save battle wishlist'}</button>
      {notice&&<p role={notice.error?'alert':'status'} className={notice.error?'form-error':'form-success'}>{notice.text}</p>}</div>
  </form>
}


function BattleSide({band,id}: {band?:Band;id:string}) {
  return <span className="battle-side" style={schoolAccent(id)}>
    {band && <Crest band={band} large/>}
    <span className="battle-side-name">{band?.name || id}</span>
  </span>
}
