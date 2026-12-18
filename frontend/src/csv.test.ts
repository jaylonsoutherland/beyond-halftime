import { expect, test } from 'vitest'
import { parseExternalCsv } from './csv'

test('imports numbered scores and preserves missing values', () => {
  expect(parseExternalCsv('band,rank,previous_rank,score\r\njackson,2,,350.2')).toEqual([{band:'jackson',rank:2,previous_rank:null,score:350.2}])
  expect(() => parseExternalCsv('band,rank\njackson,0')).toThrow()
})

