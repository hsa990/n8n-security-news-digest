import { stories, sampleDate } from './fixtures.js'
import { scoreStory, stages, summarizeBrief, watchlist } from './workflow-model.js'

const $ = selector => document.querySelector(selector)
const DONE = stages.length
const ANALYST = stages.indexOf('AI Risk Analyst')
const SCORE = stages.indexOf('Score & Flag')
const WHY = {
  Escalate: 'Rated High, and a watchlist name appears in the story. Both conditions are met.',
  Review: 'Rated High, but nothing in the story is on the watchlist. It is marked Review for a person to check.',
  Monitor: 'Not rated High, so it is monitored whether or not the watchlist matches.',
}
const pending = '<span class="pending">Pending</span>'
export const statusTag = status => `<span class="status ${status.toLowerCase()}">${status}</span>`

export function createBatch() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let results, brief
  function score(list) {
    results = stories.map(story => scoreStory(story, sampleDate, list))
    brief = summarizeBrief(results.map(result => result.row))
  }
  score(watchlist)
  let selected = 0, view = 'row', step = DONE, timer

  $('#track').innerHTML = stages.map(stage => `<li>${stage.replace('&', '&amp;')}</li>`).join('')
  $('#stories').innerHTML = stories.map((story, index) =>
    `<button type="button" class="story" data-index="${index}"><span>${story.headline}</span><small></small></button>`).join('')

  const outputs = {
    row: () => `<dl class="row-data">${Object.entries(results[selected].row).map(([key, value]) =>
      `<div><dt>${key}</dt><dd>${key === 'Status' ? statusTag(value) : value}</dd></div>`).join('')}</dl>`,
    brief: () => `<div class="brief"><p class="subject"><span>Subject</span> ${brief.subject}</p><h4>Daily Cyber Risk Brief</h4><p>${brief.summary}</p><ol>${brief.rows.map(row =>
      `<li${row === results[selected].row ? ' class="current"' : ''}><h5>${row.Headline}</h5>
        <p><strong>${row.Risk}</strong>, ${row.Category}, ${row['ECC Domain']}. Status: ${statusTag(row.Status)}</p>
        <p>Affected: ${row['Affected Technology']}. Watchlist: ${row['Watchlist Match']}.</p>
        <p>Action: ${row['Recommended Action']}</p><p class="source">${row.Source}</p></li>`).join('')}</ol>
        <p class="brief-foot">Preview only, no email is sent. Real briefs end with a reminder to verify AI output against the source.</p></div>`,
  }

  function render() {
    const rated = step > ANALYST, scored = step > SCORE, logged = step >= DONE
    document.querySelectorAll('#track li').forEach((li, index) => {
      li.classList.toggle('done', index < step)
      li.toggleAttribute('aria-current', index === step)
      if (index === step) li.setAttribute('aria-current', 'step')
    })
    document.querySelectorAll('.story').forEach((button, index) => {
      const { row } = results[index]
      button.setAttribute('aria-pressed', index === selected)
      button.querySelector('small').innerHTML = (rated ? `${row.Risk} risk` : 'Waiting for a rating') + (scored ? statusTag(row.Status) : '')
    })
    const story = stories[selected], { hits, row } = results[selected]
    $('#record').innerHTML = `<h3 id="record-title">${story.headline}</h3><p>${rated ? story.summary : 'The AI analyst has not read this story yet.'}</p>
      <dl class="facts"><div><dt>AI rating <em>prewritten</em></dt><dd>${rated ? row.Risk : pending}</dd></div>
      <div><dt>Watchlist match</dt><dd>${scored ? hits.join(', ') || 'None' : pending}</dd></div>
      <div><dt>Status</dt><dd>${scored ? statusTag(row.Status) : pending}</dd></div></dl>
      <p class="why">${scored ? WHY[row.Status] : 'The status is set at the Score &amp; Flag step.'}</p>`
    $('#output').innerHTML = logged ? outputs[view]() : '<p class="empty">The row and the email appear when the batch finishes.</p>'
  }

  function finish() {
    clearTimeout(timer)
    step = DONE
    $('#run').removeAttribute('aria-disabled')
    $('#run-status').textContent = 'Batch finished: 5 rows and 1 email.'
    render()
  }

  function run() {
    if ($('#run').hasAttribute('aria-disabled')) return
    if (reduce.matches) return finish()
    step = -1
    $('#run').setAttribute('aria-disabled', 'true')
    ;(function advance() {
      step += 1
      if (step >= DONE) return finish()
      $('#run-status').textContent = `Step ${step + 1} of ${DONE}: ${stages[step]}`
      render()
      timer = setTimeout(advance, step === ANALYST || step === SCORE ? 900 : 430)
    })()
  }

  $('#run').addEventListener('click', run)
  $('#stories').addEventListener('click', event => {
    const button = event.target.closest('.story')
    if (!button) return
    selected = Number(button.dataset.index)
    render()
  })
  document.querySelectorAll('[data-output]').forEach(button => button.addEventListener('click', () => {
    view = button.dataset.output
    document.querySelectorAll('[data-output]').forEach(other => other.setAttribute('aria-pressed', other === button))
    render()
  }))
  render()

  return {
    setWatchlist(list) {
      score(list)
      $('#list-note').hidden = list.length === watchlist.length
      render()
    },
    open(index) {
      selected = index
      view = 'row'
      document.querySelectorAll('[data-output]').forEach(b => b.setAttribute('aria-pressed', b.dataset.output === view))
      finish()
      $('.desk').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' })
      document.querySelectorAll('.story')[index].focus({ preventScroll: true })
    },
  }
}
