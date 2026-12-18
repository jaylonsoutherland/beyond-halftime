export type Mark = {name:string;value:number}
export type Scorecard = {name?:string;marks:Mark[]}

function joinMarks(marks:Mark[]) {
  return marks.map(mark=>mark.name.toLocaleLowerCase() + ' at ' + mark.value.toFixed(1) + '/10').join(' and ')
}

// Use the scores already on the card as evidence for the suggested wording.
export function draftReasoning(band:string, rank:number, cards:Scorecard[]) {
  const evidence = cards.flatMap(({name,marks})=>{
    if (!marks.length) return []
    const sorted = [...marks].sort((a,b)=>b.value-a.value)
    const best = sorted.slice(0,2)
    const weakest = sorted.at(-1)!
    const opening = name ? 'For ' + name + ', my' : 'My'
    const sentence = opening + ' highest ' + (best.length===1 ? 'mark was ' : 'marks were ') + joinMarks(best) + '.'
    const comparison = sorted.length>=3 && best[0].value-weakest.value>=1 ? ' I scored ' + joinMarks([weakest]) + ', which was lower on my card.' : ''
    return [sentence+comparison]
  })
  return evidence.length ? ['I put ' + band + ' at No. ' + rank + '.',...evidence].join(' ') : ''
}

export function polishReasoning(text:string) {
  return text.trim().split(/\n[ \t]*\n/).map(paragraph=>{
    const clean = paragraph.replace(/\s+/g,' ').trim()
      .replace(/\bi\b/g,'I')
      .replace(/\bIm\b/g,"I'm").replace(/\bi don't know\b/gi,"I don't know")
      .replace(/\s+([,!?])/g,'$1')
      .replace(/^(\p{Ll})|([.!?]\s+)(\p{Ll})/gu, (_,first:string|undefined,separator:string|undefined,next:string|undefined)=>first ? first.toUpperCase() : (separator||'')+(next||'').toUpperCase())
    return !clean || /[.!?…"”]$/.test(clean) ? clean : clean+'.'
  }).join('\n\n')
}

