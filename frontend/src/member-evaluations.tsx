import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Editor } from './admin'
import { KINDS, request, useApi, type Band, type Method, type Show } from './api'
import type { Dashboard } from './beat'
import { filmClips } from './film-room'
import { Evidence, Select, Status } from './ui'

export function MemberEvaluations({bands, dashboard, onSaved}: {
  bands: Band[]; dashboard?: Dashboard; onSaved: (published: boolean) => void
}) {
  const [params, setParams] = useSearchParams()
  const [revision, setRevision] = useState(0)
  const [clipId, setClipId] = useState('')
  const [bandId, setBandId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const library = useApi<Show[]>('/performances', revision)
  const method = useApi<Method>('/methodology')
  const selected = params.get('performance') ?? ''
  const clip = filmClips.find(item => item.youtube === clipId)
  const show = library.data?.find(item => String(item.id) === selected)
  const displayName = (id: string) => bands.find(item => item.id === id)?.name || id

  function open(id: string) {
    setParams(id ? {performance: id} : {})
  }

  async function importClip() {
    setBusy(true)
    setError('')
    try {
      const result = await request<{id: number}>('/members/evaluations/from-film', {
        method: 'POST', body: {youtube: clipId, band: bandId},
      })
      open(String(result.id))
      setRevision(current => current + 1)
    } catch (err) {
      setError((err as Error).message)
    } finally {setBusy(false)}
  }

  return <>
    <div className="two-columns studio-grid">
      <section className="panel form-panel">
        <h2>Open an evaluation</h2>
        {library.data ? <Select name="Performance" value={selected} onChange={open} options={{
          '': 'Choose a performance',
          ...Object.fromEntries(library.data.map(item => [
            item.id, [item.date, displayName(item.band), KINDS[item.kind], dashboard?.drafts.includes(item.id) ? 'Draft' : ''].filter(Boolean).join(' · '),
          ])),
        }}/> : <Status error={library.error}/>}
      </section>
      <section className="panel form-panel">
        <h2>Start from the Film Room</h2>
        <Select name="Film Room clip" value={clipId} onChange={id => {
          setClipId(id)
          const selectedClip = filmClips.find(item => item.youtube === id)
          setBandId(selectedClip?.bands.length === 1 ? selectedClip.bands[0] : '')
        }} options={{'': 'Choose recorded footage', ...Object.fromEntries(filmClips.map(item =>
          [item.youtube, item.performedOn + ' · ' + item.title + ' · ' + KINDS[item.kind]]))}}/>
        {clip && <Select name="Band to evaluate" value={bandId} onChange={setBandId}
          options={{'': 'Choose a band', ...Object.fromEntries(clip.bands.map(id => [id, displayName(id)]))}}/>}
        <button type="button" className="button dark" disabled={!bandId || busy} onClick={importClip}>Open scorecard</button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
    </div>
    {show && <div className="two-columns studio-grid">
      <section className="panel">
        <h2>{displayName(show.band)}</h2>
        <p>{show.event} · {KINDS[show.kind]}</p>
        {show.videos.map(video => <Evidence video={video} key={video.id}/>)}
        <Link to="/performances">Open the Film Room</Link>
      </section>
      {method.data ? <Editor key={show.id} show={show} method={method.data} endpoint={'/members/evaluations/' + show.id}
        onSaved={onSaved}/> : <Status error={method.error}/>}
    </div>}
  </>
}
