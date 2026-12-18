import { describe, expect, it, vi } from 'vitest'
import directory from '../../data/bands.json'
import importedPolls from '../../data/external.json'
import { type Band, type Publication, type Rank } from './api'
import { answerBeat, type BeatKnowledge } from './beat-answers'
import { understandBeat } from './beat-dialogue'

const bands = directory as Band[]
const publications: Publication[] = importedPolls.map((entry,index) => ({...entry,id:index + 1}))
const school = (id: string) => bands.find(band => band.id === id)!
const row = (id: string, rank: number, points: number, previous: number): Rank => ({
  band:school(id), rank, score:points, movement:previous-rank, previous_rank:previous, sample:2,
  eligibility:'ranked', categories:{}, notes:[], deviation:null, disagreement:null, missing:[], improvement:null,
})

function fixtures() {
  const show = {id:1, band:'jackson', event:'Test fixture', season:2026, date:'2026-10-03', kind:'zero',
    videos:[], evaluations:[
      {published:true, analyst:'jaylon', normalized:91.2, notes:'Clear attack on the opening phrase.'},
      {published:false, analyst:'kyle', normalized:80, notes:'Private draft fixture.'},
    ]}
  const reads = vi.fn(async (path: string) => {
    if (path.startsWith('/rankings?')) return {rows:[row('jackson',1,91.2,3),row('southern',2,89.5,2)]}
    if (path.startsWith('/performances?')) return [show]
    if (path.startsWith('/bands/jackson?')) return {history:[{season:2025,rank:3,score:89,snapshot:2}]}
    if (path === '/members/dashboard') return {drafts:[76],published_count:3,ranked_bands:2}
    if (path === '/methodology') return {settings:{data:{minimum_categories:8,minimum_performances:2}},rubrics:{
      stands:[{key:'cleanliness',name:'Cleanliness',focus:'Assess precision of attacks and releases.'}],
    }}
    throw new Error('Unexpected read ' + path)
  })
  const knowledge: BeatKnowledge = {bands,publications,season:2026,read:async <T,>(path: string) => await reads(path) as T}
  return {knowledge,reads}
}

describe('BEAT conversation', () => {
  it('answers greetings, slang, and mascot questions without pushing a destination', async () => {
    const {knowledge,reads} = fixtures()
    const hello = await answerBeat('wsg BEAT', {}, knowledge)
    expect(hello.mood).toBe('happy')
    expect(hello.sources).toBeUndefined()
    const intro = await answerBeat('who r u?', hello.context, knowledge)
    expect(intro.text).toContain('Band Evaluation and Analytics Technology')
    expect(intro.sources).toBeUndefined()
    expect((await answerBeat('tell me a joke', intro.context, knowledge)).text).toContain('rehearsal')
    expect((await answerBeat('what’s the fifth quarter?', {}, knowledge)).text).toContain('after the game')
    expect((await answerBeat('are you AI?', {}, knowledge)).text).toContain('conversation rules')
    expect((await answerBeat('goodnight', {}, knowledge)).mood).toBe('sleeping')
    expect((await answerBeat('wake up', {}, knowledge)).mood).toBe('surprised')
    expect(reads).not.toHaveBeenCalled()
  })

  it('resolves nicknames and asks which school when an abbreviation is ambiguous', async () => {
    const {knowledge} = fixtures()
    expect(understandBeat('Compare Ocean of Soul vs the Human Jukebox',{},bands).context.bandIds).toEqual(['txsu','southern'])
    const ambiguous = await answerBeat('tell me abt ASU', {}, knowledge)
    expect(ambiguous.text).toContain('Albany State')
    expect(ambiguous.text).toContain('Alabama State')
    expect((await answerBeat('Albany State', ambiguous.context, knowledge)).text).toContain('Marching Rams Show Band')
  })

  it('compares published ranks in the same scope and keeps the bands for a follow-up', async () => {
    const {knowledge,reads} = fixtures()
    const ask = await answerBeat('compare JSU',{},knowledge)
    const compare = await answerBeat('Southern',ask.context,knowledge)
    expect(compare.text).toContain('Jackson State is ranked higher in this model')
    expect(compare.text).toContain('89.5/100')
    expect(compare.sources?.some(link=>link.href.includes('bands=jackson%2Csouthern'))).toBe(true)
    const movement = await answerBeat('did they move?', compare.context, knowledge)
    expect(movement.text).toContain('up 2 places')
    expect(movement.text).toContain('unchanged')
    expect(reads).toHaveBeenCalledWith(expect.stringContaining('perspective=consensus'))
  })

  it('labels external rankings and reuses the scope when the subject changes', async () => {
    const {knowledge} = fixtures()
    const first = await answerBeat('where is FAMU ranked in ESPN BOTY November?',{},knowledge)
    expect(first.text).toContain('ESPN Band of the Year · November 2026 · Division I')
    expect(first.text).toContain('#2 Florida A&M University')
    expect(first.text).toContain('376 published points')
    const next = await answerBeat('what about Southern?',first.context,knowledge)
    expect(next.text).toContain('#1 Southern University')
    expect(next.sources?.[0]?.href).toBe('https://bandoftheyear.com/rankings/')
    const outside = await answerBeat('where is UCLA ranked?', next.context, knowledge)
    expect(outside.text).toContain('couldn’t identify that band')
    expect(outside.sources).toBeUndefined()
    const event = await answerBeat('who made the BOTY finals for Division II?', {}, knowledge)
    expect(event.text).toContain('Albany State vs. Virginia State')
    expect(event.text).not.toContain('published points')
    expect((await answerBeat('what does JSU stand for?', {}, knowledge)).text).toContain('JSU is short for Jackson State University')
    const switchTopic = await answerBeat('tell me a joke', next.context, knowledge)
    expect(switchTopic.text).toContain('rehearsal')
    expect(switchTopic.sources).toBeUndefined()
  })

  it('retrieves conference listings, historical records, scoring anchors, and published reviews', async () => {
    const {knowledge} = fixtures()
    expect((await answerBeat('SWAC West',{},knowledge)).text).toContain('West Division')
    expect((await answerBeat('JSU ranking history',{},knowledge)).text).toContain('2025 · #3')
    expect((await answerBeat('scoring criteria for cleanliness',{},knowledge)).text).toContain('precision of attacks')
    const reviewed = await answerBeat('what did Jaylon say about JSU?',{},knowledge)
    expect(reviewed.text).toContain('Clear attack')
    expect(reviewed.text).not.toContain('Private')
  })

  it('carries a band into a footage follow-up and declines to invent missing information', async () => {
    const {knowledge} = fixtures()
    const films = await answerBeat('show me JSU clips', {}, knowledge)
    expect(films.sources?.some(link => link.href.startsWith('https://www.youtube.com/watch?v='))).toBe(true)
    const next = await answerBeat('and 5Q?', films.context, knowledge)
    expect(next.context).toMatchObject({intent:'film',phase:'fifth',bandIds:['jackson']})
    expect(next.sources?.some(link=>link.href.includes('kind=fifth'))).toBe(true)
    const unknown = await answerBeat('Who discovered Neptune?', next.context, knowledge)
    expect(unknown.mood).toBe('confused')
    expect(unknown.context).toEqual(next.context)
  })

  it('personalizes greetings and limits drafts to the signed-in member', async () => {
    const {knowledge,reads} = fixtures()
    const visitor = await answerBeat('show my drafts',{},knowledge)
    expect(visitor.text).toContain('Sign in')
    expect(reads).not.toHaveBeenCalled()
    const member = {...knowledge,member:{id:'jaylon',name:'Jaylon'} as const}
    expect((await answerBeat('hey',{},member)).text).toContain('Hey, Jaylon')
    expect((await answerBeat('show Kyle’s drafts',{},member)).text).toContain('your own drafts')
    expect(reads).not.toHaveBeenCalled()
    const pending = await answerBeat('show my pending evaluations',{},member)
    expect(pending.text).toContain('1 unfinished evaluation, Jaylon')
    expect(pending.sources?.[0]?.href).toBe('/members/evaluations?performance=76')
  })
})
