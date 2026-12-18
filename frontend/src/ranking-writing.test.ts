import { expect, test } from 'vitest'
import { draftReasoning, polishReasoning } from './ranking-writing'

test('drafts a first-person explanation grounded in only supplied scores',()=>{
  const result = draftReasoning('Sonic Boom of the South',2,[{name:'Fifth Quarter',marks:[{name:'Creativity',value:9.3},{name:'Precision',value:8.8},{name:'Balance',value:7.5}]}])
  expect(result).toContain('No. 2')
  expect(result).toContain('Fifth Quarter')
  expect(result).toContain('creativity at 9.3/10 and precision at 8.8/10')
  expect(result).toContain('balance at 7.5/10')
  expect(draftReasoning('A',1,[{marks:[]}])).toBe('')
})

test('lightly polishes the user’s words and preserves paragraphs',()=>{
  expect(polishReasoning('  i put JSU first because that brass sound was crazy  \n\n the drill was clean too'))
    .toBe('I put JSU first because that brass sound was crazy.\n\nThe drill was clean too.')
})

