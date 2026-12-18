import { KINDS, MODELS, PERSPECTIVES, publishedRankingName, type Band, type Method, type Profile,
  type Publication, type Ranking, type Show } from './api'
import { botyFinals } from './boty-finals'
import { type BeatMood } from './beat-character'
import { understandBeat, type BeatContext, type BeatQuestion } from './beat-dialogue'
import { conferenceDirectories, conferenceSeason } from './conference-data'
import { filmClips, performanceDate } from './film-room'

export type BeatSource = {label: string; href: string}
export type BeatResponse = {text: string; mood: BeatMood; sources?: BeatSource[]; context: BeatContext}

type BeatMember = {id: 'jaylon' | 'kyle'; name: string}
type PrivateDashboard = {drafts: number[]; published_count: number; ranked_bands: number}
export type BeatKnowledge = {
  bands: Band[]
  publications?: Publication[]
  season: number
  member?: BeatMember
  read: <T>(path: string) => Promise<T>
}

const terms: Record<string, string> = {
  zero: 'The zero quarter is the exchange between bands before kickoff. It usually takes place in or near the stands.',
  fifth: 'The fifth quarter is the exchange between bands after the game. The scoreboard may be off, but the stands are still listening.',
  halftime: 'Halftime is the break in the game when bands can present a field show with music, drill, and visual elements.',
  stand: 'Stand tunes are short arrangements played from the stands. They have to make their point even when the field is halfway across the stadium.',
  pocket: 'Playing in the pocket means settling into a steady groove together. It depends on timing and feel across sections, especially rhythm and percussion.',
  drill: 'Drill is the movement and formations of the band on the field. Timing, spacing, alignment, and how well shapes read from the stands all matter.',
  hbcus: 'HBCUs are historically Black colleges and universities. Their marching band traditions include stand tunes, field shows, and postgame exchanges, with different styles at different schools.',
}

const amount = new Intl.NumberFormat('en-US', {maximumFractionDigits: 2})
const display = (band: Band) => band.name.replace(/ University(?: and A&M College)?$/, '')
const bandSource = (band: Band): BeatSource => ({label: display(band) + ' profile', href: '/bands/' + band.id})
const source = (label: string, href: string): BeatSource => ({label, href})
const say = (question: BeatQuestion, text: string, mood: BeatMood = 'speaking', sources?: BeatSource[]): BeatResponse => ({
  text, mood, sources, context: question.context,
})

function aboutBeat(question: BeatQuestion) {
  if (/\b(?:mean|meaning|stand for|stands for|called)\b/.test(question.words)) {
    return say(question, 'BEAT stands for Band Evaluation and Analytics Technology. The name has a second meaning too. A beat is the pulse that keeps a marching band in step.', 'happy')
  }
  return say(question, 'I’m BEAT, Beyond Halftime’s marching bass drum. My name stands for Band Evaluation and Analytics Technology. I can look up band profiles, scores, and Film Room footage, or talk through what to listen for.', 'happy')
}

function casual(question: BeatQuestion) {
  const text = question.words
  if (/goodnight|sleep/.test(text)) return say(question, 'I’ll rest the drumhead. Catch you after rehearsal.', 'sleeping')
  if (/wake up/.test(text)) return say(question, 'I’m up. Somebody count me in.', 'surprised')
  if (/joke/.test(text)) return say(question, 'A bass drum walked into rehearsal late. The director said, “At least now we know where beat one is.”', 'happy')
  if (/favorite/.test(text)) return say(question, 'I’ll take a clean entrance and a good arrangement from any band. Pick two schools and I can tell you what our published scores actually say.', 'skeptical')
  if (/excited/.test(text)) return say(question, 'Same here. There’s a great moment when the crowd realizes what song the band just set up.', 'excited')
  if (/tired|sad/.test(text)) return say(question, 'That’s a good time to take the tempo down. I’m here if you want to talk bands or find something to watch.', 'listening')
  if (/thanks|thank you|bet|nice|cool|lol|thats/.test(text)) return say(question, 'You got it.', 'happy')
  return say(question, 'Doing well. I’ve been counting off since the gates opened. How are you doing?', 'happy')
}

function profile(question: BeatQuestion) {
  const band = question.bands[0]
  if (!band) return say(question, 'Which school or marching band do you mean?', 'listening')
  if (band.abbreviation && /\b(?:stand for|short for|abbreviation)\b/.test(question.words)) {
    return say(question, band.abbreviation + ' is short for ' + band.name + '.', 'speaking', [bandSource(band)])
  }
  const program = band.band ? display(band) + ' is home to the ' + band.band + '.' :
    'The directory has a record for ' + band.name + '. Its marching band name is still unverified here.'
  const location = band.location ? ' It’s based in ' + band.location + '.' : ''
  return say(question, program + location + (band.conference ? ' The directory lists it in the ' + band.conference + '.' : ''), 'speaking', [bandSource(band)])
}

function conference(question: BeatQuestion, knowledge: BeatKnowledge) {
  const {bands, context, words} = question
  const id = context.conference || bands[0]?.conference
  const conference = conferenceDirectories.find(item => item.id === id)
  if (!conference) {
    return id && bands[0] ? say(question, display(bands[0]) + ' is listed in the ' + id + '.', 'speaking', [bandSource(bands[0])])
      : say(question, 'Which conference are you looking at? The directory covers the SWAC, MEAC, SIAC, and CIAA.', 'listening', [source('Conference directory', '/conferences')])
  }
  if (bands.length && !context.conference) return say(question, display(bands[0]) + ' is listed in the ' + conference.name + ' (' + id + ').',
    'speaking', [source(id + ' band directory', '/conferences/' + id.toLowerCase())])
  const divisions = conference.groups.filter(group => !/\b(?:east|west)\b/.test(words) || words.includes(group.label.split(' ')[0].toLowerCase()))
  const groups = divisions.length ? divisions : conference.groups
  const roster = groups.map(group => group.label + ' — ' + group.schools.flatMap(id => {
    const band = knowledge.bands.find(item => item.id === id)
    return band ? [display(band)] : []
  }).sort().join(', '))
  const text = conferenceSeason + ' ' + conference.name + ' directory\n' + roster.join('\n')
  return say(question, text, 'speaking', [source(id + ' band directory', '/conferences/' + id.toLowerCase())])
}

function listLimit(words: string, fallback: number) {
  if (/\b(?:number one|number 1|who(?:s| is) (?:first|leading|on top))\b/.test(words)) return 1
  const value = words.match(/\btop (\d+|three|five|ten)\b/)?.[1]
  const count = value === 'three' ? 3 : value === 'five' ? 5 : value === 'ten' ? 10 : Number(value)
  return Number.isInteger(count) ? Math.min(10, Math.max(1, count)) : fallback
}

const movementText = (change: number | null, hasPrevious: boolean) => change
  ? (change > 0 ? 'up ' : 'down ') + Math.abs(change) + (Math.abs(change) === 1 ? ' place' : ' places')
  : hasPrevious ? 'unchanged' : 'no previous position to compare'

function event(question: BeatQuestion, knowledge: BeatKnowledge) {
  const {context, words} = question
  const season = context.season ?? knowledge.season
  if (season !== botyFinals.season) return say(question, 'I don’t have a verified event announcement for that season.', 'confused')
  const matchups = botyFinals.matchups.filter(item => !context.division || item.division === context.division)
  const teams = matchups.map(item => 'Division ' + item.division + ' · ' + item.teams.map(team => team.name).join(' vs. '))
  const outcome = /\b(?:won|winner|results?)\b/.test(words) ? 'I have the announced matchups. Our records don’t show a verified finals result.\n\n' : ''
  return say(question, outcome + 'ESPN Band of the Year Finals · ' + botyFinals.dateLabel + '\n' +
    botyFinals.venue + ' · ' + botyFinals.city + '\n' + teams.join('\n'), 'speaking',
    [source('Event announcement', botyFinals.eventUrl), source('Beyond Halftime finals coverage', '/external' +
      (context.division ? '?division=' + context.division : ''))])
}

const calendarMonths = 'january february march april may june july august september october november december'.split(' ')
function external(question: BeatQuestion, knowledge: BeatKnowledge, publications: Publication[]) {
  const {context, bands, words} = question
  const season = context.season ?? knowledge.season
  const seasonPolls = publications.filter(poll => poll.season === season &&
    (!context.period || poll.period.toLowerCase().includes(context.period)) &&
    (!/\b(?:espn|boty|band of the year)\b/.test(words) || publishedRankingName(poll) === 'ESPN Band of the Year'))
  const dateOrder = (poll: Publication) => poll.date || poll.season + '-' +
    String(calendarMonths.indexOf(poll.period.toLowerCase()) + 1).padStart(2, '0')
  const sorted = [...seasonPolls].sort((left, right) => dateOrder(right).localeCompare(dateOrder(left)) || right.id - left.id)
  const divisions = context.division ? [context.division] : [...new Set(bands.map(band => band.division))]
  const latest = [...new Set(divisions.length ? divisions : sorted.map(poll => poll.division))].flatMap(division =>
    sorted.find(poll => poll.division === division) || [])
  if (!latest.length) return say(question, 'I couldn’t find an imported external poll for ' +
    [context.period, season, context.division && 'Division ' + context.division].filter(Boolean).join(' ') + '.', 'confused')
  const sources = latest.map(poll => source(publishedRankingName(poll) + ' · ' + poll.period, poll.url))
    .filter((link, index, links) => links.findIndex(item => item.href === link.href) === index)
  const text = latest.map(poll => {
    const entries = [...poll.entries].filter(entry => {
      const band = knowledge.bands.find(item => item.id === entry.band)
      return (!bands.length || bands.some(item => item.id === entry.band)) && (!context.conference || band?.conference === context.conference)
    }).sort((left, right) => context.intent === 'movement' && !bands.length
      ? ((right.previous_rank ?? right.rank) - right.rank) - ((left.previous_rank ?? left.rank) - left.rank)
      : left.rank - right.rank)
    const heading = publishedRankingName(poll) + ' · ' + poll.period + ' ' + poll.season + ' · Division ' + poll.division
    const lines = entries.slice(0, bands.length || listLimit(words, 3)).map(entry => {
      const name = knowledge.bands.find(band => band.id === entry.band)?.name || entry.band
      const trend = context.intent === 'movement' ? ' · ' + movementText(entry.previous_rank === null ? null : entry.previous_rank - entry.rank, entry.previous_rank !== null) : ''
      return '#' + entry.rank + ' ' + name + (entry.score === null ? '' : ' · ' + amount.format(entry.score) + ' published points') + trend
    })
    const omitted = bands.filter(band => band.division === poll.division && !entries.some(entry => entry.band === band.id))
    return [heading, ...lines, ...omitted.map(band => display(band) + ' is outside the entries in this import.'),
      ...(lines.length || omitted.length ? [] : ['No entry matches the requested scope.'])].join('\n')
  }).join('\n\n')
  const qualifier = context.model && context.model !== 'all' ? '\n\nThe imported poll is an overall ranking.' : ''
  const cause = context.intent === 'movement' && /\bwhy\b/.test(words) ? '\n\nThe poll records changes in position. It doesn’t explain why a band moved.' : ''
  return say(question, text + qualifier + cause, 'speaking', sources)
}

function rankQuery(question: BeatQuestion, season: number) {
  const {model = 'all', analyst = 'consensus', conference, division} = question.context
  const params = new URLSearchParams({season: String(season), model, perspective: analyst})
  if (conference) params.set('conference', conference)
  if (division) params.set('division', division)
  return params
}

function rankingLabel(context: BeatContext, season: number) {
  return [PERSPECTIVES[context.analyst || 'consensus'], season, MODELS[context.model || 'all'], context.conference,
    context.division && 'Division ' + context.division].filter(Boolean).join(' · ')
}

async function official(question: BeatQuestion, knowledge: BeatKnowledge) {
  const {context, bands, words} = question
  const season = context.season ?? knowledge.season
  const params = rankQuery(question, season)
  const rankings = await knowledge.read<Ranking>('/rankings?' + params)
  const heading = rankingLabel(context, season)
  const link = source('View this ranking', '/rankings?' + params)
  const matching = bands.length ? bands.map(band => rankings.rows.find(row => row.band.id === band.id)) :
    rankings.rows.filter(row => row.rank !== null)
  if (context.intent === 'movement' && !bands.length) {
    const changes = matching.filter(row => row?.movement).sort((a, b) => Math.abs(b!.movement!) - Math.abs(a!.movement!))
    const lines = changes.slice(0, 3).map(row => display(row!.band) + ' · #' + row!.rank + ' · ' + movementText(row!.movement, true))
    return say(question, heading + '\n' + (lines.join('\n') || 'No movement is available for this ranking and prior-season comparison.'),
      lines.length ? 'speaking' : 'skeptical', [link])
  }
  const lines = matching.slice(0, bands.length || listLimit(words, 5)).map((row, index) => {
    const name = row ? display(row.band) : display(bands[index])
    if (!row) return name + ' is outside this ranking scope.'
    if (row.rank === null) {
      const count = row.sample ? ' · ' + row.sample + ' scored performance' + (row.sample === 1 ? '' : 's') : ''
      return name + ' · No eligible rank' + count
    }
    return '#' + row.rank + ' ' + name + (row.score === null ? '' : ' · ' + amount.format(row.score) + '/100') +
      (context.intent === 'movement' ? ' · ' + movementText(row.movement, row.previous_rank !== null) : '')
  })
  const explanation = context.intent === 'movement' && /\bwhy\b/.test(words)
    ? '\n\nA position change shows what moved. It takes comparable scorecards to explain why.' : ''
  const noRanks = !lines.length && 'No bands have an eligible published rank for this scope.'
  const links = context.intent === 'compare'
    ? [link, source('Open the side-by-side scorecard', '/compare?' + new URLSearchParams({bands: bands.map(band => band.id).join(',')}))]
    : [link]
  const firstTwo = matching.filter(row => row?.rank != null)
  const comparison = context.intent === 'compare' && bands.length === 2 && firstTwo.length === 2
    ? (firstTwo[0]!.rank === firstTwo[1]!.rank
      ? 'The two bands are tied in this ranking.'
      : display((firstTwo[0]!.rank! < firstTwo[1]!.rank! ? firstTwo[0] : firstTwo[1])!.band) + ' is ranked higher in this model.') + '\n\n'
    : ''
  return say(question, comparison + heading + '\n' + (noRanks || lines.join('\n')) + explanation,
    noRanks || (context.intent === 'compare' && !matching.every(row => row?.rank != null)) ? 'skeptical' : 'speaking', links)
}

async function history(question: BeatQuestion, knowledge: BeatKnowledge) {
  const {bands, context, years} = question
  if (context.source === 'external') {
    const publications = knowledge.publications ?? await knowledge.read<Publication[]>('/external')
    const seasons = years.length > 1 ? years : [context.season ?? knowledge.season, (context.season ?? knowledge.season) - 1]
    const results = seasons.map(season => external({...question, context: {...context, season}}, knowledge, publications))
    return say(question, results.map(item => item.text).join('\n\n'), 'speaking', results.flatMap(item => item.sources || []))
  }
  const season = context.season ?? knowledge.season
  if (years.length > 1 || bands.length !== 1 && (years.length || /\blast (?:year|season)\b/.test(question.words))) {
    const compared = years.length ? years.slice(0, 2) : [season - 1]
    const results = await Promise.all(compared.map(year => official({...question, context: {...context, season: year}}, knowledge)))
    return say(question, results.map(item => item.text).join('\n\n'), 'speaking', results.flatMap((item, i) =>
      (item.sources || []).map(link => ({...link, label: compared[i] + ' rankings'}))))
  }
  if (bands.length !== 1) {
    return say(question, 'Name a band or two seasons and I can check the archive. For example, “Jackson State ranking history” or “2025 vs. 2026 rankings.”',
      'listening', [source('Ranking archive', '/rankings')])
  }
  const band = bands[0]
  const profile = await knowledge.read<Profile>('/bands/' + band.id + '?' + rankQuery(question, season))
  const rows = [...profile.history].filter(item => !years.length || years.includes(item.season))
    .sort((a, b) => b.season - a.season || b.snapshot - a.snapshot)
    .filter((item, index, all) => all.findIndex(other => other.season === item.season) === index)
  if (rows.length) return say(question, display(band) + ' · Archived rankings\n' +
    rows.slice(0, 5).map(row => row.season + ' · #' + row.rank + (row.score === null ? '' : ' · ' + amount.format(row.score) + '/100')).join('\n'),
    'speaking', [bandSource(band)])
  if (years.length || /\blast (?:year|season)\b/.test(question.words)) {
    return official({...question, context: {...context, season: years[0] ?? season - 1}}, knowledge)
  }
  return say(question, 'I don’t have an archived ranked position for ' + display(band) + ' in this model.',
    'confused', [bandSource(band)])
}

async function film(question: BeatQuestion, knowledge: BeatKnowledge) {
  const {context, bands} = question
  const season = context.season ?? knowledge.season
  const phase = context.phase
  const filtered = new URLSearchParams({season: String(season)})
  if (phase) filtered.set('kind', phase)
  if (bands.length === 1) filtered.set('band', bands[0].id)
  const link = source('Open the Film Room', '/performances?' + filtered)
  const catalog = filmClips.map(clip => ({...clip, url:'https://www.youtube.com/watch?v=' + clip.youtube}))
  const verified = (await knowledge.read<Show[]>('/performances?season=' + season)).flatMap(show =>
    show.videos.filter(video => video.verified).map(video => ({
      youtube:video.youtube, title:video.title, kind:show.kind, performedOn:show.date, bands:[show.band, show.opponent],
      creator:'', url:video.url,
    })))
  // Curated clips retain their creator credit when the same video also supports an evaluation.
  const matches = [...catalog, ...verified].filter(clip => clip.performedOn.startsWith(String(season) + '-') &&
      (!phase || clip.kind === phase) && bands.every(band => clip.bands.includes(band.id)))
  const picks = matches.filter((clip, index) => matches.findIndex(other => other.youtube === clip.youtube) === index)
    .sort((left, right) => right.performedOn.localeCompare(left.performedOn)).slice(0, 3)
  if (!picks.length) {
    return say(question, 'I couldn’t verify a matching Film Room clip for ' +
      [bands.map(display).join(' and '), phase && KINDS[phase], season].filter(Boolean).join(' · ') + '.', 'confused', [link])
  }
  const descriptions = picks.map(clip => [clip.title, KINDS[clip.kind],
    performanceDate.format(new Date(clip.performedOn + 'T00:00:00Z')), clip.creator].filter(Boolean).join(' · '))
  const sources = picks.map(clip => source('Watch ' + clip.title, clip.url))
  return say(question, 'Here’s what the Film Room has cataloged.\n' + descriptions.join('\n'), 'speaking', [...sources, link])
}

async function methodology(question: BeatQuestion, knowledge: BeatKnowledge) {
  const method = await knowledge.read<Method>('/methodology')
  const {minimum_categories, minimum_performances} = method.settings.data
  const group = question.context.phase === 'halftime' ? 'halftime' : 'stands'
  const category = method.rubrics[group]?.find(item => 'category:' + item.key === question.context.model)
  const text = category ? category.name + ' · ' + category.focus :
    'The ' + (group === 'halftime' ? 'halftime' : 'stands') + ' rubric uses 1–10 category marks. A performance needs at least ' +
    minimum_categories + ' scored categories. Rankings require at least ' + minimum_performances +
    ' eligible performances. The rubric includes ' + (method.rubrics[group] || []).slice(0, 4).map(item => item.name.toLowerCase()).join(', ') + '.'
  return say(question, text, 'speaking', [source('Read the scoring methodology', '/methodology')])
}

async function evaluations(question: BeatQuestion, knowledge: BeatKnowledge) {
  const {context, bands} = question
  const season = context.season ?? knowledge.season
  const shows = await knowledge.read<Show[]>('/performances?season=' + season)
  const analyst = context.analyst === 'consensus' ? undefined : context.analyst
  const found = shows.filter(show => (!bands.length || bands.some(band => band.id === show.band)) &&
    (!context.phase || show.kind === context.phase)).flatMap(show => show.evaluations
    .filter(item => item.published && (!analyst || item.analyst === analyst)).map(item => ({show, item}))).slice(0, 3)
  const sources = found.flatMap(({show}) => {
    const band = knowledge.bands.find(entry => entry.id === show.band)
    return band ? [bandSource(band)] : []
  }).filter((link, index, all) => all.findIndex(item => item.href === link.href) === index)
  if (!found.length) return say(question, 'I couldn’t find a published evaluation for ' + season +
    (bands.length ? ' matching ' + bands.map(display).join(', ') : ' in that scope') + '.', 'confused')
  const entries = found.map(({show,item}) => {
    const credited = item.analyst === 'jaylon' ? 'Jaylon' : item.analyst === 'kyle' ? 'Kyle' : 'Published analyst'
    const notes = item.notes?.trim() || ''
    const excerpt = notes ? notes.length > 280 ? notes.slice(0, 280).trimEnd() + '…' : notes : ''
    return [credited + ' · ' + show.event + ' · ' + show.date,
      item.normalized === null ? '' : amount.format(item.normalized) + '/100',
      excerpt ? '“' + excerpt + '”' : ''].filter(Boolean).join('\n')
  })
  return say(question, 'Published evaluations\n\n' + entries.join('\n\n'), 'speaking', sources)
}

async function pending(question: BeatQuestion, knowledge: BeatKnowledge) {
  const member = knowledge.member
  if (!member) return say(question, 'Sign in to your member profile to see your own drafts and evaluation history.',
    'listening', [source('Members only', '/members')])
  if (question.requestedAnalyst && question.requestedAnalyst !== member.id) {
    return say(question, 'I can show you your own drafts. I can also look up published evaluations by either analyst.', 'skeptical')
  }
  const dashboard = await knowledge.read<PrivateDashboard>('/members/dashboard')
  const count = dashboard.drafts.length
  const opener = count ? 'You have ' + count + ' unfinished evaluation' + (count === 1 ? '' : 's') + ', ' + member.name + '.' :
    'Your evaluation queue is clear, ' + member.name + '.'
  return say(question, opener + ' You’ve published ' + dashboard.published_count +
    (dashboard.published_count === 1 ? ' evaluation.' : ' evaluations.'), count ? 'speaking' : 'happy',
    [source(count ? 'Resume an evaluation' : 'Open my evaluations', '/members/evaluations' + (count ? '?performance=' + dashboard.drafts[0] : ''))])
}

export async function answerBeat(message: string, context: BeatContext, knowledge: BeatKnowledge, turn = 0): Promise<BeatResponse> {
  const question = understandBeat(message, context, knowledge.bands)
  if (question.ambiguity.length) {
    const choices = question.ambiguity.slice(0, 4)
    return {...say(question, 'Which school did you mean? ' + choices.map(display).join(' or ') + '?', 'listening'),
      context: {...question.context, intent: question.context.intent === 'unknown' ? 'profile' : question.context.intent, awaitingBand: true}}
  }
  if (question.unmatchedBand) {
    return {...say(question, 'I couldn’t identify that band in our directory. What’s the full school or marching band name?', 'listening'),
      context: {...question.context, bandIds: [], awaitingBand: true}}
  }
  switch (question.context.intent) {
    case 'identity': return {...aboutBeat(question), context}
    case 'greeting': {
      const greeting = knowledge.member ? 'Hey, ' + knowledge.member.name + '.' : ['Hey, good to see you.', 'Hey, welcome back.'][Math.floor(turn / 2) % 2]
      return {...say(question, greeting + ' What’s on your mind?', 'happy'), context}
    }
    case 'casual': return {...casual(question), context}
    case 'capabilities': return say(question,
      'I use conversation rules and Beyond Halftime’s records. I can follow a band or ranking across a few messages and cite what I find. I don’t watch clips or generate new performance observations.', 'speaking')
    case 'define': return say(question, terms[question.context.term || ''], 'speaking')
    case 'profile': return profile(question)
    case 'conference': return conference(question, knowledge)
    case 'event': return event(question, knowledge)
    case 'film': return film(question, knowledge)
    case 'method': return methodology(question, knowledge)
    case 'evaluations': return evaluations(question, knowledge)
    case 'pending': return pending(question, knowledge)
    case 'history': return history(question, knowledge)
    case 'compare':
      if (question.bands.length < 2) {
        return {...say(question, question.bands.length ? 'Which band should I compare with ' + display(question.bands[0]) + '?' :
          'Which bands should I put side by side? Two school names or abbreviations work.', 'listening'),
          context: {...question.context, awaitingBand: true}}
      }
      if (question.bands.length > 4) return say(question, 'Pick up to four bands for one scorecard.', 'listening')
      return question.context.source === 'external'
        ? external(question, knowledge, knowledge.publications ?? await knowledge.read<Publication[]>('/external'))
        : official(question, knowledge)
    case 'movement':
    case 'rankings':
      return question.context.source === 'external'
        ? external(question, knowledge, knowledge.publications ?? await knowledge.read<Publication[]>('/external'))
        : official(question, knowledge)
    default: return {...say(question, 'I couldn’t match that to anything I can verify here. Try a band, a ranking, a marching term, or a specific performance.', 'confused'), context}
  }
}
