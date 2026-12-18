import type { ExternalEntry } from './api'

// Studio imports a narrow CSV format with ID and numeric columns.
export function parseExternalCsv(csv: string): ExternalEntry[] {
  const rows = csv.trim().replace(/^\uFEFF/, '').split(/\r?\n/).map(row => row.split(',').map(cell => cell.trim().replace(/^"|"$/g, '')))
  const [headers, ...data] = rows
  if (!headers.includes('band') || !headers.includes('rank')) throw new Error('CSV requires band and rank headers.')
  return data.filter(row=>row.some(Boolean)).map(row=>{
    const cell = (key:string) => row[headers.indexOf(key)] || ''
    const band = cell('band')
    const rank = Number(cell('rank'))
    const previous_rank = cell('previous_rank') ? Number(cell('previous_rank')) : null
    const score = cell('score') ? Number(cell('score')) : null
    if (!band || !Number.isSafeInteger(rank) || rank < 1 || (previous_rank !== null && (!Number.isSafeInteger(previous_rank) || previous_rank < 1)) || (score !== null && !Number.isFinite(score))) throw new Error('Check the institution ID and numeric values in your CSV.')
    return {band,rank,previous_rank,score}
  })
}

