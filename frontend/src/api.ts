import { useEffect, useState } from 'react'

export interface Band {
  id: string; name: string; band: string | null; abbreviation: string; location: string;
  conference: string; division: string; status: string; hbcu: boolean; source: string;
  band_source: string | null; verified: string; director?: string | null; description?: string | null;
  website?: string | null; logo?: string | null; official_logo?: string | null; logo_source?: string | null
}
export interface Rank {
  rank: number | null; previous_rank: number | null; movement: number | null; band: Band;
  score: number | null; sample: number; eligibility: string; categories: Record<string, number>;
  notes: string[]; deviation: number | null; disagreement: number | null; missing: string[]; improvement: number | null
}
export interface Ranking { rows: Rank[]; season: number; version: number; model: string; perspective: string }
export interface Snapshot extends Ranking { id: number; date: string }
export interface ExternalEntry { band: string; rank: number; previous_rank: number | null; score: number | null }
export interface Publication {
  id: number; publisher: string; division: string; period: string; season: number; date: string | null;
  url: string; methodology: string; entries: ExternalEntry[]
}
export function publishedRankingName(publication: Publication) {
  return publication.publisher === 'Band of the Year' && /^https:\/\/(?:www\.)?bandoftheyear\.com(?:\/|$)/i.test(publication.url)
    ? 'ESPN Band of the Year'
    : publication.publisher
}

export interface Video {
  id: number; youtube: string; title: string; url: string; verified: boolean; embeddable: boolean
}
export interface Observation { seconds: number; text: string }
export interface Evaluation {
  analyst: string; scores: Record<string, number | null>; notes: string; observations: Observation[];
  normalized: number | null; evaluated_categories: number; published: boolean; version: number
}
export interface Show {
  id: number; band: string; event: string; season: number; date: string; kind: string;
  song: string; opponent: string; videos: Video[]; evaluations: Evaluation[]
}
export interface Settings {
  minimum_categories: number; minimum_performances: number; missing: string;
  weights: Record<string, Record<string, number>>; analysts: Record<string, number>
}
export interface Category { key: string; name: string; focus: string; anchors: Record<string, string> }
export interface Method {
  settings: { id: number; data: Settings }; rubrics: Record<string, Category[]>;
  types: Record<string, string>; classifications: string[]; sections: string[]
}
export interface Profile {
  band: Band; national: Rank | null; conference: Rank | null; performances: Show[];
  external: Publication[]; history: { season: number; rank: number; score: number | null; snapshot: number }[]
}
export interface Session { user: string; role: string; season: number; member_names?:Partial<Record<"jaylon"|"kyle",string>> }

export async function request<T>(path: string, options?: { method?: string; body?: unknown; signal?: AbortSignal }): Promise<T> {
  const headers = new Headers()
  if (options?.body !== undefined) headers.set('Content-Type', 'application/json')
  const reply = await fetch('/api' + path, {
    method: options?.method, headers, signal: options?.signal,
    body: options?.body === undefined ? undefined : JSON.stringify(options.body),
  })
  if (!reply.ok) {
    // A failed sign-in stays in its form. A protected request can signal an expired session.
    if (reply.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('bh:expired'))
    const error = await reply.json().catch(() => ({}))
    if (Array.isArray(error.detail)) throw new Error(error.detail.map((item: {loc: string[]; msg: string}) => item.loc.slice(1).join('.') + ' — ' + item.msg).join(' / '))
    throw new Error(error.detail || 'The server could not complete this request.')
  }
  return reply.json()
}

export function useApi<T>(path: string | null, refresh = 0) {
  const [state, setState] = useState<{ key: string | null; data?: T; error?: string }>({ key: null })
  const key = path ? [path, refresh].join(' ') : null
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    request<T>(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setState({ key, data })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key, error: error.message })
    })
    return () => controller.abort()
  }, [path, refresh, key])
  // Keep previous results out of the view while the new URL or revision loads.
  return state.key === key ? state : { key }
}

export const KINDS: Record<string, string> = { zero: 'Zero Quarter', halftime: 'Halftime', fifth: 'Fifth Quarter', battle: 'Battle of the Bands', stand: 'Stand Tunes' }
export const MODELS: Record<string, string> = {
  all: 'All performances', gameday: 'Complete Game Day', quarters: 'Zero + Fifth Quarter', ...KINDS,
  'category:musicianship': 'Musicianship', 'category:musicality': 'Musicality',
  'category:arrangement': 'Arrangement', 'category:cleanliness': 'Cleanliness', 'category:difficulty': 'Difficulty',
  'category:tone': 'Tone quality', 'category:balance': 'Balance and blend', 'category:energy': 'Energy and presence',
  'category:percussion': 'Percussion execution', 'category:originality': 'Originality', 'category:brass': 'Brass',
  'category:woodwind': 'Woodwinds', 'category:creativity': 'Halftime creativity', consistency: 'Consistency', improved: 'Most improved',
}
export const PERSPECTIVES = { consensus: 'Beyond Halftime Consensus', jaylon: 'Jaylon’s Rankings', kyle: 'Kyle’s Rankings' }
export const CORE = ['SWAC', 'MEAC', 'SIAC', 'CIAA']
export const score = (value: number | null | undefined, precision = 1) => value == null ? '—' : value.toFixed(precision)
export const label = (value: string) => value.replaceAll('_', ' ').replace(/^./, char => char.toUpperCase())

