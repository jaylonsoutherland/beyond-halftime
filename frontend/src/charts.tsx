import { CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { label, score } from './api'
import { State } from './ui'

export function History({values}: {values:{period:string;rank:number}[]}) {
  if (!values.length) return <State title="No historical positions available"/>
  return <div className="panel"><ResponsiveContainer width="100%" height={220}><LineChart data={values}><CartesianGrid stroke="var(--line)" strokeDasharray="3 3"/><XAxis dataKey="period" tick={{fill:"var(--muted)"}}/><YAxis reversed domain={[1,'auto']} allowDecimals={false} tick={{fill:"var(--muted)"}}/><Tooltip contentStyle={{backgroundColor:"var(--surface)",borderColor:"var(--line)"}} labelStyle={{color:"var(--ink)"}}/><Line dataKey="rank" stroke="var(--link)" strokeWidth={2} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>
}

export function RadarPanel({values}: {values: { name: string; categories: Record<string, number> }[]}) {
  const nonempty = values.filter(v => Object.keys(v.categories).length)
  const keys = [...new Set(nonempty.flatMap(v => Object.keys(v.categories)))].filter(k => nonempty.every(v => k in v.categories))
  if (keys.length < 3) return <State title="Waiting for category scores">Scores appear on a 1–10 scale. The chart appears once at least three categories have scores in common.</State>
  const data = keys.map(key => ({category: label(key), ...Object.fromEntries(nonempty.map((v, i) => ['v' + i, v.categories[key]]))}))
  const colors = ['var(--chart-one)','var(--chart-two)','var(--chart-three)','var(--chart-four)']
  return <div className="radar"><p className="radar-guide">Each spoke shows one scoring category from 1 to 10. A point farther from the center means a higher score.</p><ResponsiveContainer width="100%" height={320}><RadarChart data={data} outerRadius="65%"><PolarGrid stroke="var(--border-strong)"/><PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: 'var(--muted)' }}/><PolarRadiusAxis domain={[1, 10]} ticks={[1, 4, 7, 10]} tick={{ fontSize: 10, fill: 'var(--muted)' }}/><Tooltip contentStyle={{backgroundColor:"var(--surface)",borderColor:"var(--line)"}} labelStyle={{color:"var(--ink)"}} formatter={value => score(Number(value))}/>{nonempty.length > 1 && <Legend wrapperStyle={{fontSize:12}}/>}{nonempty.map((v, i) => <Radar key={v.name} name={v.name} dataKey={'v' + i} stroke={colors[i]} fill={colors[i]} fillOpacity={0.16} isAnimationActive={false}/>)}</RadarChart></ResponsiveContainer></div>
}

