import { MODELS, type Band } from './api'
import { conferenceDirectories } from './conference-data'

export type BeatIntent = 'greeting' | 'identity' | 'casual' | 'capabilities' | 'profile' | 'conference' |
  'rankings' | 'event' | 'movement' | 'history' | 'compare' | 'film' | 'method' | 'evaluations' | 'pending' | 'define' | 'unknown'

export type BeatContext = {
  intent?: BeatIntent
  bandIds?: string[]
  season?: number
  model?: string
  phase?: string
  conference?: string
  division?: string
  source?: 'official' | 'external'
  period?: string
  analyst?: 'jaylon' | 'kyle' | 'consensus'
  term?: string
  awaitingBand?: boolean
}

export type BeatQuestion = {
  words: string
  context: BeatContext & {intent: BeatIntent}
  bands: Band[]
  ambiguity: Band[]
  years: number[]
  unmatchedBand?: boolean
  requestedAnalyst?: 'jaylon' | 'kyle'
}

export function beatWords(text: string) {
  return text.normalize('NFKD').toLowerCase()
    .replace(/(?:\b[a-z]\.){2,}(?:[a-z]\b)?/g, acronym => acronym.replace(/\./g, ''))
    .replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/\b(?:r|u|ur|abt|wanna|tryna|rn|vs|v)\b/g, word => ({
      r:'are', u:'you', ur:'your', abt:'about', wanna:'want to', tryna:'trying to', rn:'right now', vs:'versus', v:'versus',
    })[word] ?? word)
}

const programAliases: Record<string, string[]> = {
  jackson:['jackson state', 'sonic boom', 'the boom'],
  southern:['southern', 'human jukebox', 'jukebox'],
  txsu:['texas southern', 'texas state southern', 'txsu', 'tsu houston', 'ocean of soul'],
  famu:['florida a and m', 'florida am', 'marching 100', 'marching hundred'],
  ncat:['nc a and t', 'n c a and t', 'north carolina a and t', 'a and t', 'aggies', 'blue and gold marching machine'],
  prairie:['pv', 'prairie view', 'pv a and m', 'pvam', 'marching storm'],
  grambling:['grambling', 'grambling state', 'world famed'],
  scsu:['south carolina state', 'sc state', 'marching 101'],
  bcu:['bethune', 'bethune cookman', 'b cu'],
  aamu:['alabama a and m', 'alabama am', 'alabama a and m bulldogs'],
  tennessee:['tennessee state', 'aristocrat of bands', 'aob'],
  virginiastate:['virginia state', 'trojan explosion'],
  norfolk:['norfolk state', 'spartan legion'],
  nccu:['nc central', 'north carolina central', 'sound machine'],
  wssu:['winston salem state', 'red sea of sound'],
}

function findPrograms(words: string, bands: Band[], previous: BeatContext) {
  const aliases = new Map<string, Band[]>()
  for (const band of bands) {
    const names = new Set([band.name, band.band ?? '', band.abbreviation,
      band.name.replace(/\s+(?:University|College)(?:\s+and\s+A&M\s+College)?(?:\s*\([^)]+\))?$/i, ''),
      ...(programAliases[band.id] || [])].map(beatWords))
    for (const alias of names) {
      if (alias.length > 1) aliases.set(alias, [...(aliases.get(alias) || []), band])
    }
  }
  // A longer match wins at the same position, so Texas Southern stays distinct from Southern.
  const text = ' ' + words + ' '
  const matches = [...aliases].flatMap(([name, candidates]) => {
    const index = text.indexOf(' ' + name + ' ')
    return index < 0 ? [] : [{name, candidates, index}]
  }).sort((left, right) => right.name.length - left.name.length)
  const found: typeof matches = []
  for (const match of matches) {
    if (!found.some(other => match.index < other.index + other.name.length && other.index < match.index + match.name.length)) {
      found.push(match)
    }
  }
  const ordered = found.sort((left, right) => left.index - right.index)
  const selected: Band[] = []
  let ambiguity: Band[] = []
  for (const {candidates} of ordered) {
    const previousMatch = candidates.filter(band => previous.bandIds?.includes(band.id))
    const band = candidates.length === 1 ? candidates[0] : previousMatch.length === 1 ? previousMatch[0] : undefined
    if (!band) ambiguity = candidates
    else if (!selected.some(item => item.id === band.id)) selected.push(band)
  }
  return {bands: selected, ambiguity}
}

const terms: [string, RegExp][] = [
  ['zero', /\b(?:zero quarter|0q|0 q|0 quarter|pre game|pregame|before kickoff)\b/],
  ['fifth', /\b(?:fifth quarter|5th quarter|5 quarter|5q|5 q|post game|postgame|after the game)\b/],
  ['halftime', /\b(?:half time|halftime|field show)\b/],
  ['stand', /\b(?:stand tunes?|in the stands|stands battle)\b/],
  ['pocket', /\b(?:in the pocket|the pocket|pocket)\b/],
  ['drill', /\b(?:drill|formations?|field pictures)\b/],
  ['hbcus', /\b(?:hbcu|hbcus|h b c u)\b/],
]

const conversationalRules: [BeatIntent, RegExp][] = [
  ['pending', /\b(?:(?:my|our|jaylons?|kyles?) (?:drafts?|queue|unfinished|pending|to do)|pending evaluations?|evaluations? (?:do i have |are )?(?:left|pending|unfinished)|what do i need to (?:score|finish|evaluate)|dashboard|my evaluations|what have i published)\b/],
  ['identity', /\b(?:who are you|who you|who is beat|what is beat|whats beat|what are you$|your name|what .*\b(?:beat|your name|it)\b.*\b(?:stand for|mean)\b|(?:meaning|purpose) (?:of|behind) (?:beat|your name)|introduce yourself|why .*called beat|beat stands? for)\b/],
  ['capabilities', /\b(?:are you (?:an? )?(?:ai|llm|chatbot)|what can you do|how do you work|language model|can you hear|did you watch)\b/],
  ['define', /^(?:what (?:is|are|does|do)|whats|define|explain|tell me what)\b/],
  ['history', /\b(?:historical|history|over time|last season|last year|since last|archive|year over year|compare seasons)\b/],
  ['movement', /\b(?:move(?:ment|d|s)?|climb(?:ed)?|drop(?:ped)?|fell|went (?:up|down)|risers|biggest jump|changed positions?)\b/],
  ['evaluations', /\b(?:evaluations?|published reviews?|analyst (?:notes|reviews?|scores?)|reviews?|what did (?:jaylon|kyle|the analysts?) (?:say|think|give|score)|what (?:was|were) .* scored)\b/],
  ['method', /\b(?:methodology|rubrics?|criteria|scoring (?:rules|system|categories)|how (?:do|does|are|is|to) .* (?:judge|score|rank|grade)|how (?:is|was) .* calculated|score (?:anchor|scale))\b/],
  ['compare', /\b(?:compare|comparison|versus|head to head|who(?:s| is| was) better|who wins|who you got|who got it|better than|differen(?:ce|t) between)\b/],
  ['film', /\b(?:videos?|footage|clips?|film room|watch|recent performances?|find a performance|play (?:a|the) recording)\b/],
  ['event', /\b(?:espn|boty|band of the year)\b.*\b(?:finals?|finalists?|championship|matchups?|winner|results?)\b|\b(?:finals?|finalists?|championship|who won)\b.*\b(?:boty|band of the year)\b|\b(?:when is|where is) (?:the )?(?:espn )?(?:boty|band of the year)\b/],
  ['rankings', /\b(?:ranks?|ranked|rankings?|polls?|boty|espn|band of the year|top (?:\d+|three|five|ten)|number one|who(?:s| is) (?:first|leading|on top)|standing(?:s)?)\b/],
  ['conference', /\b(?:conferences?|division (?:east|west)|(?:east|west) division|who(?:s| is) in)\b/],
  ['greeting', /^(?:hi|hello|hey|hiya|yo|sup|wsg|wass?up|whats up|what it do|good (?:morning|afternoon|evening))(?: beat)?$/],
  ['casual', /^(?:how (?:are|you) (?:you|doing)|how are you doing|how are things|hows it going|what are you up to|you good|im (?:good|great|tired|sad|excited)|thanks|thank you|bet|cool|nice|lol|thats (?:wild|funny|cool)|tell me a joke|do you have a favorite band|whos your favorite band|goodnight|go to sleep|wake up)(?: beat)?$/],
]

export function understandBeat(message: string, previous: BeatContext, catalog: Band[]): BeatQuestion {
  const words = beatWords(message)
  const {bands: fresh, ambiguity} = findPrograms(words, catalog, previous)
  const years = [...new Set([...words.matchAll(/\b(?:19|20)\d{2}\b/g)].map(match => Number(match[0])))]
  const term = terms.find(([, pattern]) => pattern.test(words))?.[0]
  const phase = term && ['zero','fifth','halftime','stand'].includes(term) ? term : undefined
  const category = Object.entries(MODELS).find(([key, title]) => key.startsWith('category:') && (' '+words+' ').includes(' '+beatWords(title)+' '))?.[0]
  const conference = conferenceDirectories.find(item => new RegExp('\\b'+item.id.toLowerCase()+'\\b').test(words) || words.includes(beatWords(item.name)))?.id
  const explicitDivision = words.match(/\b(?:division|div|d)\s*(ii|i|2|1)\b|\b(d1|d2|dii|di)\b/)
  const divisionMatch = explicitDivision?.[1] ?? explicitDivision?.[2]
  const division = divisionMatch ? /ii|2/.test(divisionMatch) ? 'II' : 'I' : undefined
  const source = /\b(?:espn|boty|band of the year|external)\b/.test(words) ? 'external' :
    /\b(?:official|consensus|beyond halftime|bh)\b/.test(words) ? 'official' : undefined
  const period = words.match(/\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/)?.[0]
  const requestedAnalyst = words.match(/\b(jaylon|kyle)(?:s)?\b/)?.[1] as BeatQuestion['requestedAnalyst']
  const question = conversationalRules.find(([intent, pattern]) =>
    (intent !== 'define' || (!!term && !fresh.length && !/\b(?:ranks?|ranked|rankings?|clips?|video|scores?)\b/.test(words)))
    && pattern.test(words))?.[0]
  const continuation = /^(?:what about|how about|and|same for|okay then|ok then|how did (?:they|it)|(?:show|find) (?:me )?(?:them|those)|why\b)|\b(?:their|them|those|they|that band|the other one|same (?:year|season))\b/.test(words)
  const unmatchedBand = !fresh.length && !continuation &&
    /\b(?:where (?:is|was) .+ ranked|(?:is|was) .+ ranked|rank (?:of|for) .+|how (?:does|did) .+ rank)\b/.test(words)
  const previousNeedsBands = previous.awaitingBand && fresh.length > 0
  const sourceFollowUp = !question && (source || division || years.length || period || category) && previous.intent
  const filmFollowUp = phase && previous.intent === 'film' && !question
  const newFilmTopic = phase && !question && !['rankings','movement','history','compare','evaluations','film'].includes(previous.intent || '')
  const intent = years.length > 1 && fresh.length < 2 && (question === 'compare' || question === 'rankings' || !question)
    ? 'history'
    : question ?? (newFilmTopic ? 'film' : undefined) ?? ((continuation || previousNeedsBands || sourceFollowUp || filmFollowUp) ? previous.intent : undefined)
      ?? (fresh.length > 1 ? 'compare' : fresh.length ? 'profile' : conference ? 'conference' : phase ? 'film' : category ? 'method' : 'unknown')
  const keepsContext = continuation || previousNeedsBands || sourceFollowUp || filmFollowUp ||
    ((!fresh.length || intent === previous.intent) && ['rankings','movement','history','compare','film','evaluations','method'].includes(intent))
  const sameRankSeries = ['rankings','movement','history','compare'].includes(intent) && previous.intent && ['rankings','movement','history','compare'].includes(previous.intent)
  const followAnalyst = intent === 'evaluations' && requestedAnalyst && /\bwhat did\b/.test(words)
  const carryBand = ['profile','rankings','movement','history','compare','film','evaluations','conference'].includes(intent) &&
    (continuation || filmFollowUp || previousNeedsBands || followAnalyst || (!!keepsContext && (Boolean(sameRankSeries) || intent === previous.intent)))
  const bands = fresh.length ? (previousNeedsBands && intent === 'compare'
    ? [...catalog.filter(band => previous.bandIds?.includes(band.id) && !fresh.some(newBand => newBand.id === band.id)), ...fresh]
    : fresh) : carryBand ? (previous.bandIds || []).flatMap(id => catalog.filter(band => band.id === id)) : []
  const intentSwitch = intent !== previous.intent && !sameRankSeries
  const model = category ?? (/\b(?:zero and fifth|zero plus fifth|both quarters)\b/.test(words) ? 'quarters'
    : /\b(?:full game|complete game day|game day experience)\b/.test(words) ? 'gameday' : phase)
  return {
    words, bands, ambiguity, years, requestedAnalyst, unmatchedBand,
    context: {
      intent, bandIds: bands.map(band => band.id),
      season: years[0] ?? (keepsContext ? previous.season : undefined),
      phase: phase ?? (intent === previous.intent && keepsContext ? previous.phase : undefined),
      model: model ?? (!intentSwitch && keepsContext ? previous.model : undefined),
      conference: conference ?? (!intentSwitch && keepsContext && !fresh.length ? previous.conference : undefined),
      division: division ?? (!intentSwitch && keepsContext && !fresh.length ? previous.division : undefined),
      source: source ?? (!intentSwitch && keepsContext ? previous.source : undefined),
      period: period ?? (!intentSwitch && keepsContext && !years.length && !source ? previous.period : undefined),
      analyst: requestedAnalyst ?? (!intentSwitch && keepsContext ? previous.analyst : undefined),
      term,
    },
  }
}
