import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Pencil } from 'lucide-react'
import { score, useApi, type Band, type Category, type Method } from './api'
import { Crest, Section, Select, Status } from './ui'
import { RUBRIC_OPTIONS, ScoreInput, ScoringGuide, isValidMark, validMarks, type Rubric, type Scores } from './scorecard-fields'

type MarksByBand = Record<string, Scores>

export function ComparisonScorecard({bands}: {bands:Band[]}) {
  const method = useApi<Method>('/methodology')
  const [rubric,setRubric] = useState<Rubric>('stands')
  const [step,setStep] = useState(0)
  const [reviewEdit,setReviewEdit] = useState(false)
  // Key practice marks by rubric and band so switching either selection preserves entered scores.
  const [marks,setMarks] = useState<Record<Rubric,MarksByBand>>({stands:{},halftime:{}})
  const questionId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const focusQuestion = useRef(false)
  const categories = method.data?.rubrics[rubric] ?? []
  const category = categories[step]
  // The step after the last category is the review sheet.
  const summaryStep = categories.length
  const showingSummary = step === summaryStep
  const stepOptions = {
    ...Object.fromEntries(categories.map(({name}, index) => [index, name])),
    [summaryStep]: 'Score summary',
  }
  const submitLabel = reviewEdit
    ? 'Back to score summary'
    : step + 1 === summaryStep ? 'See score summary' : 'Next category'

  // Move focus after a step button takes the reader to a new heading.

  useEffect(()=>{
    if (focusQuestion.current) {
      heading.current?.focus()
      focusQuestion.current = false
    }
  },[step])

  function moveTo(next:number) {
    focusQuestion.current = true
    setStep(next)
  }

  function advance(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (reviewEdit) {
      setReviewEdit(false)
      moveTo(summaryStep)
    } else if (!showingSummary) moveTo(step+1)
  }

  function updateMark(bandId: string, categoryKey: string, value: number | null) {
    setMarks(current => ({
      ...current,
      [rubric]: {
        ...current[rubric],
        [bandId]: {...current[rubric][bandId], [categoryKey]: value},
      },
    }))
  }

  return <Section title="Judge the bands" id="judge-the-bands">
    <p className="judge-intro">Score the same category for each band before moving on. Practice scores stay on this page until you leave or reload.</p>
    {!method.data ? <Status error={method.error}/> : <div className="panel judge-panel">
      <div className="judge-settings">
        <Select name="Scoring rubric" value={rubric} options={RUBRIC_OPTIONS} onChange={value => {
          setRubric(value as Rubric)
          setStep(0)
          setReviewEdit(false)
        }}/>
        <Select name="Scorecard step" value={String(step)} options={stepOptions} onChange={value => {
          setReviewEdit(false)
          setStep(Number(value))
        }}/>
      </div>
      <form onSubmit={advance}>
        <div className="judge-question" key={step}>
          {category ? <>
            <div><p className="micro">Category {step+1} of {categories.length}</p><h3 id={questionId} tabIndex={-1} ref={heading}>{category.name}</h3></div>
            <div className="judge-guide"><ScoringGuide category={category}/></div>
            <fieldset className="judge-bands" aria-labelledby={questionId}>
              {bands.map(band=><div className="judge-band" key={band.id}>
                <Crest band={band}/>
                <label className="field">
                  <span>{band.name}</span>
                  <ScoreInput value={marks[rubric][band.id]?.[category.key] ?? null}
                    onChange={value => updateMark(band.id, category.key, value)}/>
                </label>
              </div>)}
            </fieldset>
            <p className="muted">Enter a score from 1 to 10. Leave any category you couldn’t judge blank.</p>
          </> : <>
            <h3 id={questionId} tabIndex={-1} ref={heading}>Your practice scores</h3>
            <p className="muted">Each average uses only the categories you scored. For a fair comparison, score the same categories for each band.</p>
            <p className="muted">Choose a category to edit its scores. A dash means there’s no valid score for that band.</p>
            <PracticeScoreSheet bands={bands} categories={categories} marks={marks[rubric]} onEdit={index=>{
              setReviewEdit(true)
              moveTo(index)
            }}/>
          </>}
        </div>
        <div className="judge-actions">
          <button type="button" className="button profile-secondary" disabled={!step} onClick={()=>moveTo(step-1)}><ArrowLeft size={16}/> Previous category</button>
          {!showingSummary && <button type="submit" className="button dark">
            {submitLabel} <ArrowRight size={16}/>
          </button>}
        </div>
      </form>
    </div>}
  </Section>
}

function PracticeScoreSheet({bands,categories,marks,onEdit}: {
  bands:Band[];categories:Category[];marks:MarksByBand;onEdit:(index:number)=>void
}) {
  // Use the same valid marks for the average and completion count.
  const totals = bands.map(band=>{
    const entries = validMarks(categories,marks[band.id] ?? {})
    const average = entries.length ? entries.reduce((sum,mark)=>sum+mark.value,0)/entries.length : null
    return {id:band.id,average,count:entries.length}
  })
  return <div className="table-wrap judge-sheet" role="region" aria-label="Practice score sheet" tabIndex={0}>
    <table>
      <caption className="sr-only">Practice scores by category and band</caption>
      <thead><tr><th scope="col">Category</th>{bands.map(band=><th scope="col" key={band.id}>
        <span className="judge-sheet-band"><Crest band={band}/>{band.name}</span>
      </th>)}</tr></thead>
      <tbody>{categories.map(({key,name},index)=><tr key={key}>
        <th scope="row"><button type="button" aria-label={'Edit '+name+' scores'} onClick={()=>onEdit(index)}>
          {name} <Pencil size={14} aria-hidden="true"/>
        </button></th>
        {bands.map(band=>{
          const mark = marks[band.id]?.[key]
          return <td key={band.id}>{isValidMark(mark) ? score(mark) : <span className="muted">—<span className="sr-only"> Unscored</span></span>}</td>
        })}
      </tr>)}</tbody>
      <tfoot>
        <tr><th scope="row">Average</th>{totals.map(({id,average})=><td key={id} className="judge-average">
          {average===null?'Unscored':score(average)+' / 10'}
        </td>)}</tr>
        <tr><th scope="row">Categories scored</th>{totals.map(({id,count})=><td key={id}>{count} of {categories.length}</td>)}</tr>
      </tfoot>
    </table>
  </div>
}
