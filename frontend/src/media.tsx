import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { MODELS, PERSPECTIVES, score, useApi, type Band, type Publication, type Rank, type Ranking } from './api'
import { Select, Status } from './ui'

const templates = {
  swac:'SWAC Top 5',i:'Division I Top 10',ii:'Division II Top 10',national:'National Top 25',weekly:'Weekly Power Rankings',
  report:'Band report card',compare:'Head-to-head comparison',disagreement:'Analyst disagreements',
  external:'External vs. Beyond Halftime',leaders:'Category leaders',movement:'Ranking movement',recap:'Season recap',
}
const sizes = {'1080×1080':'1080 × 1080','1080×1350':'1080 × 1350','1920×1080':'1920 × 1080','1080×1920':'1080 × 1920'}

function download(url:string,name:string) {
  const link=document.createElement('a'); link.href=url; link.download=name; link.click()
}
function saveFile(body:string,mime:string,name:string) {
  const url=URL.createObjectURL(new Blob([body],{type:mime})); download(url,name); setTimeout(()=>URL.revokeObjectURL(url),1000)
}
// Treat text that looks like a formula as text when the CSV opens in a spreadsheet.
const quote = (data:unknown) => {
  const text=String(data??'')
  return '"' + (/^[=+\-@\t\r]/.test(text) && typeof data==='string' ? "'"+text : text).replaceAll('"','""') + '"'
}
type GraphicRow = {left:string; right:string}
type Graphic = {title:string; subtitle:string; analyst:string; accent:string; width:number; height:number; rows:GraphicRow[]}
export function drawGraphic(canvas:HTMLCanvasElement,graphic:Graphic) {
  const {title,subtitle,analyst,accent,width,height,rows}=graphic
  canvas.width=width; canvas.height=height
  const ctx=canvas.getContext('2d')
  if (!ctx) return
  const pad=Math.round(Math.min(width,height)*0.055)
  const columns=rows.length>13?2:1
  const count=Math.ceil(rows.length/columns)
  const top=pad+172
  const step=Math.min(71,(height-top-pad-74)/Math.max(count,1))
  const span=(width-pad*(columns+1))/columns
  ctx.fillStyle='#14213d';ctx.fillRect(0,0,width,height)
  ctx.fillStyle=accent;ctx.fillRect(0,0,width,12)
  ctx.font='bold 24px Arial';ctx.fillText('BEYOND HALFTIME',pad,pad+24)
  ctx.fillStyle='#faf9f6';ctx.font='bold 76px Arial';ctx.fillText(title,pad,pad+109,width-2*pad)
  ctx.fillStyle='#d8d5cc';ctx.font='26px Arial';ctx.fillText([subtitle,analyst].filter(Boolean).join(' · '),pad,pad+154,width-2*pad)
  for(const [i,row] of rows.entries()) {
    const x=pad+Math.floor(i/count)*(span+pad)
    const y=top+(i%count+1)*step
    ctx.fillStyle='#35445c';ctx.fillRect(x,y+Math.min(11,step*.2),span,1)
    ctx.font='bold '+Math.min(32,step*.62)+'px Arial'
    ctx.fillStyle='#faf9f6';ctx.fillText(row.left,x,y,span*.73)
    ctx.fillStyle=accent;ctx.textAlign='right';ctx.fillText(row.right,x+span,y,span*.25);ctx.textAlign='left'
  }
  if (!rows.length) {ctx.font='28px Arial';ctx.fillStyle='#d8d5cc';ctx.fillText('No eligible published data',pad,top+step)}
  ctx.font='22px Arial';ctx.fillStyle='#d8d5cc';ctx.fillText('HBCU MARCHING BAND ANALYSIS',pad,height-pad)
}
function standardRow(row:Rank):GraphicRow {
  return {left:(row.rank ? '#'+row.rank+'   ' : '')+row.band.name,right:score(row.score)}
}

export function Media({bands,season}: {bands:Band[];season:number}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [template,setTemplate] = useState<keyof typeof templates>('national')
  const [size,setSize] = useState('1080×1080')
  const [title,setTitle] = useState('')
  const [period,setPeriod] = useState('')
  const [credit,setCredit] = useState('')
  const [accent,setAccent] = useState('#c9a227')
  const [year,setYear] = useState(String(season))
  const [perspective,setPerspective] = useState('consensus')
  const [model,setModel] = useState('all')
  const [first,setFirst] = useState('')
  const [second,setSecond] = useState('')
  const [points,setPoints] = useState<string|null>(null)
  const [width,height] = size.split('×').map(Number)
  const conference=template==='swac'?'&conference=SWAC':''
  const division=template==='i'?'&division=I':template==='ii'?'&division=II':''
  const years=useApi<number[]>('/seasons')
  const rankings=useApi<Ranking>('/rankings?'+new URLSearchParams({season:year,perspective,model})+conference+division)
  const external=useApi<Publication[]>(template==='external'?'/external':null)
  const all=rankings.data?.rows.filter(row=>row.eligibility==='official')||[]
  const limit=template==='swac'?5:template==='national'?25:10
  const pub=external.data?.find(p=>p.season===Number(year) && p.division==='I')
  const relevant=template==='report'||template==='compare'?all.filter(row=>row.band.id===first || (template==='compare' && row.band.id===second)):
    template==='disagreement'?[...all].filter(r=>r.disagreement!==null).sort((a,b)=>b.disagreement!-a.disagreement!):
    template==='movement'?[...all].filter(r=>r.movement!==null).sort((a,b)=>Math.abs(b.movement!)-Math.abs(a.movement!)):all
  const report=relevant[0]
  const rows:GraphicRow[]=template==='report'&&report?Object.entries(report.categories).map(([key,value])=>({left:key.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase()),right:score(value)+'/10'})):
    template==='external' && pub?pub.entries.slice(0,10).map(item=>({left:bands.find(b=>b.id===item.band)?.name||item.band,right:'#'+item.rank+' / '+(all.find(r=>r.band.id===item.band)?.rank??'—')})):
    relevant.slice(0,limit).map(row=>template==='disagreement'?{left:row.band.name,right:score(row.disagreement,2)}:
    template==='movement'?{left:row.band.name,right:(row.movement!>0?'+':'')+row.movement}:standardRow(row))
  const subtitle=[year,period,template==='external'&&pub?pub.publisher+' / BH rank':MODELS[model]].filter(Boolean).join(' · ')
  useEffect(()=>{if(canvas.current)drawGraphic(canvas.current,{title:title||templates[template],subtitle,analyst:credit,accent,width,height,rows})})
  const talkingPoints = relevant.slice(0,limit).flatMap(row=>[
    row.band.name+': '+score(row.score)+' across '+row.sample+' eligible performances.',
    ...row.notes.map(note=>'Analyst observation: '+note),
  ]).join('\n\n')
  const file='beyond-halftime-'+template+'-'+year
  const payload={template,season:Number(year),period,model,perspective,methodology:rankings.data?.version,rows:template==='external'?rows:relevant.slice(0,limit)}
  return <div className="two-columns"><section className="panel form-panel"><h2>Media Studio</h2><Select name="Template" value={template} options={templates} onChange={v=>{setTemplate(v as keyof typeof templates);if(v==='leaders')setModel('category:musicianship');else setModel('all');setPoints(null)}}/><Select name="Canvas size" value={size} options={sizes} onChange={setSize}/><Select name="Season" value={year} options={Object.fromEntries((years.data||[season]).map(y=>[y,String(y)]))} onChange={setYear}/><Select name="Model" value={model} options={MODELS} onChange={setModel}/><Select name="Perspective" value={perspective} options={PERSPECTIVES} onChange={setPerspective}/>
    {(template==='report'||template==='compare')&&<Select name="First band" value={first} options={{'':'Choose a band',...Object.fromEntries(bands.map(b=>[b.id,b.name]))}} onChange={setFirst}/>}
    {template==='compare'&&<Select name="Second band" value={second} options={{'':'Choose a band',...Object.fromEntries(bands.filter(b=>b.id!==first).map(b=>[b.id,b.name]))}} onChange={setSecond}/>}
    <label className="field"><span>Headline</span><input maxLength={90} placeholder={templates[template]} value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="field"><span>Ranking period</span><input maxLength={70} value={period} onChange={e=>setPeriod(e.target.value)}/></label><label className="field"><span>Analyst credit</span><input maxLength={80} value={credit} onChange={e=>setCredit(e.target.value)}/></label><label className="field"><span>Brand accent</span><input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label>
    <div className="button-row"><button className="button gold" onClick={()=>{if(canvas.current)download(canvas.current.toDataURL('image/png'),file+'.png')}}><Download size={16}/> PNG</button><button className="button dark" onClick={()=>saveFile(JSON.stringify(payload,null,2),'application/json',file+'.json')}>JSON</button><button className="button dark" onClick={()=>saveFile(['program,value',...rows.map(row=>[quote(row.left),quote(row.right)].join(','))].join('\r\n'),'text/csv',file+'.csv')}>CSV</button></div>
  </section><section className="panel form-panel"><h2>Live preview</h2>{rankings.error && <Status error={rankings.error}/>}<canvas ref={canvas} role="img" aria-label={'Graphic preview for '+(title||templates[template])}/><h3>YouTube talking points</h3><button className="text-button" onClick={()=>setPoints(talkingPoints||'No eligible published evaluation data is available for this selection.')}>Generate from published evaluations</button>{points!==null&&<label className="field"><span>Editable talking points</span><textarea value={points} onChange={e=>setPoints(e.target.value)}/></label>}</section></div>
}

