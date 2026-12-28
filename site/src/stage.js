import { stories, sampleDate } from './fixtures.js'
import { scoreStory, watchlist } from './workflow-model.js'
import { statusTag } from './batch.js'

const $ = selector => document.querySelector(selector)
const FILM = './film/'
const LENGTH = 24
// Label cues, in film seconds. They follow the cuts in media/edit.cjs.
const CUES = { slips: [5.05, 17.2], 'rating-a': [7.6, 17.2], 'rating-b': [9.6, 17.2], match: [11, 17.2], status: [14.3, 17.2], rows: [22.3, Infinity] }
const CAPTIONS = [
  [0, 'Two stories arrive in the same morning batch.'],
  [5, 'The AI analyst rates both of them High.'],
  [10.8, 'The Fortinet story matches the watchlist. The other does not.'],
  [14.3, 'High with a match is marked Escalate. High without one goes to Review.'],
  [17.2, 'Both go into the register as rows.'],
]
const FRAMES = [
  { image: 'arrival', at: 4 }, { image: 'compare', at: 10 }, { image: 'decision', at: 16 }, { image: 'end', at: LENGTH },
]
// The two High stories in the batch.
const pair = stories.map((story, index) => ({ story, index })).filter(({ story }) => story.risk === 'High')

export function createStage({ openInBatch, setWatchlist }) {
  const stage = $('#stage'), film = $('#film'), still = $('#still'), patch = $('#patch'), caption = $('#caption'), seek = $('#seek')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const stacked = matchMedia('(max-width: 1023px), (max-aspect-ratio: 5/4)')
  const crop = () => (stacked.matches ? 'square' : 'wide')
  let state = 'poster', frame = 0, loadTimer, ticking = false

  // ---- Labels -------------------------------------------------------------
  pair.forEach(({ story, index }, slot) => {
    const { hits, row } = scoreStory(story, sampleDate)
    document.querySelector(`[data-slip="${slot}"]`).innerHTML =
      `<p class="slip-status" data-cue="status">${row.Status}</p><p class="slip-headline" data-cue="slips">${story.headline}</p>
       <p class="slip-rating" data-cue="rating-${'ab'[slot]}"><span>Rating</span>${row.Risk}</p>
       <p class="slip-match" data-cue="match"><span>Watchlist</span>${hits.join(', ') || 'No match'}</p>`
    const card = document.querySelector(`[data-case="${slot}"]`)
    card.dataset.cue = 'rows'
    card.innerHTML = `<h3>${story.headline}</h3><dl><div><dt>Rating</dt><dd>${row.Risk}</dd></div><div><dt>Watchlist</dt><dd data-field="match"></dd></div>
      <div><dt>Status</dt><dd data-field="status"></dd></div></dl><button type="button" class="text-btn">Open its register row</button>`
    card.querySelector('button').addEventListener('click', () => openInBatch(index))
  })

  function applyRule() {
    const on = $('#on-list').checked
    const list = on ? watchlist : watchlist.filter(name => name !== 'Fortinet')
    pair.forEach(({ story }, slot) => {
      const { hits, row } = scoreStory(story, sampleDate, list)
      const card = document.querySelector(`[data-case="${slot}"]`)
      card.querySelector('[data-field="match"]').textContent = hits.join(', ') || 'No match'
      card.querySelector('[data-field="status"]').innerHTML = statusTag(row.Status)
    })
    patch.classList.toggle('on', !on)
    setWatchlist(list)
    $('#bench-title').textContent = on ? 'Same rating. Different status.' : 'Same rating. Same status.'
    $('#bench-why').textContent = on
      ? 'The AI analyst rated both stories High. Only the first names a technology on the watchlist, so the workflow marks it Escalate. The second goes to Review.'
      : 'Without Fortinet on the watchlist, neither story matches. Both are still High, so both go to Review and nothing escalates.'
  }

  // The film and its frames always tell the story with the full watchlist.
  function resetRule() {
    $('#on-list').checked = true
    applyRule()
  }

  function applyTime(time) {
    document.querySelectorAll('[data-cue]').forEach(element => {
      const [from, to] = CUES[element.dataset.cue]
      element.classList.toggle('on', time >= from && time < to)
    })
    const line = CAPTIONS.findLast(([from]) => time >= from)[1]
    if (caption.textContent !== line) caption.textContent = line
  }

  // ---- States -------------------------------------------------------------
  // Is the visitor still with the stage, or have they moved on to the page below?
  function attending() {
    const active = document.activeElement, { top, bottom } = stage.getBoundingClientRect()
    return stage.contains(active) || (active === document.body && bottom > 100 && top < innerHeight)
  }

  function setLoading(on) {
    clearTimeout(loadTimer)
    stage.toggleAttribute('data-loading', on)
    $('#watch').textContent = on ? 'Loading the film' : 'Watch the film'
    $('#again').textContent = on ? 'Loading the film' : reduce.matches ? 'See the four frames again' : 'Replay the film'
  }

  function setState(next) {
    state = next
    stage.dataset.state = next
    $('#intro').inert = next !== 'poster'
    $('.film-only').inert = next !== 'film'
    $('.frames-only').inert = next !== 'frames'
    $('.compare-only').inert = next !== 'compare'
    document.querySelectorAll('.bench, .case').forEach(element => { element.inert = next !== 'compare' })
  }

  const bringIntoView = () => { if (stage.getBoundingClientRect().top < -80) stage.scrollIntoView({ block: 'start' }) }

  function showStill(name) {
    const load = () => { still.src = `${FILM}${name}-${crop()}.webp` }
    still.dataset.name = name
    load()
    still.hidden = false
  }

  function compare({ follow = true } = {}) {
    const here = attending()
    setLoading(false)
    film.pause()
    showStill('end')
    patch.src ||= FILM + 'paper-patch.webp'
    patch.hidden = false
    applyTime(LENGTH)
    setState('compare')
    caption.textContent = 'Change the watchlist to see what the mark depends on.'
    if (here) $('#bench-title').focus({ preventScroll: true })
    if (here && follow) bringIntoView()
  }

  function showFrame(index, note) {
    frame = index
    film.pause()
    patch.hidden = true
    showStill(FRAMES[index].image)
    setState('frames')
    applyTime(FRAMES[index].at)
    if (note) caption.textContent = `${note} ${caption.textContent}`
    $('#prev').disabled = index === 0
    $('#next').textContent = index === FRAMES.length - 1 ? 'Compare the cases' : 'Next frame'
  }

  // ---- Film ---------------------------------------------------------------
  function loadFilm() {
    const src = `${FILM}film-${crop()}.mp4`
    if (film.getAttribute('src') === src && !film.error) return
    film.src = src
    film.preload = 'auto'
  }

  function fallback() {
    if (state === 'film' || !stage.hasAttribute('data-loading')) return
    setLoading(false)
    film.removeAttribute('src')
    startFrames('The film did not load, so here are its four frames.')
  }

  function startFrames(note) {
    const here = attending()
    resetRule()
    showFrame(0, note)
    if (here) { $('#next').focus({ preventScroll: true }); bringIntoView() }
  }

  async function play() {
    if (reduce.matches) return startFrames()
    if (stage.hasAttribute('data-loading')) return
    setLoading(true)
    loadFilm()
    loadTimer = setTimeout(fallback, 12000)
    try {
      if (film.currentTime) film.currentTime = 0
      await film.play()
    } catch (error) {
      if (error.name !== 'AbortError') fallback()
    }
  }

  function tick() {
    if (state !== 'film') { ticking = false; return }
    applyTime(film.currentTime)
    if (document.activeElement !== seek || !film.paused) seek.value = film.currentTime
    seek.setAttribute('aria-valuetext', `${Math.round(film.currentTime)} of ${LENGTH} seconds`)
    if (film.paused) ticking = false
    else requestAnimationFrame(tick)
  }
  const startTicking = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick) } }

  film.addEventListener('playing', () => {
    if (stage.hasAttribute('data-loading')) {
      setLoading(false)
      // The visitor moved on while it loaded: leave the stage as it was.
      if (!attending()) { film.pause(); return }
      still.hidden = true
      patch.hidden = true
      resetRule()
      applyTime(film.currentTime)
      setState('film')
      $('#toggle').focus({ preventScroll: true })
      bringIntoView()
    } else if (state !== 'film') film.pause()
    startTicking()
  })
  film.addEventListener('seeked', () => { if (state === 'film') startTicking() })
  film.addEventListener('play', () => { $('#toggle').textContent = 'Pause' })
  film.addEventListener('pause', () => { $('#toggle').textContent = 'Play' })
  film.addEventListener('ended', () => { if (state === 'film') compare({ follow: false }) })
  film.addEventListener('error', () => { if (state === 'film') compare({ follow: false }); else fallback() })

  // ---- Controls -----------------------------------------------------------
  const watch = $('#watch')
  for (const type of ['pointerenter', 'focus']) watch.addEventListener(type, () => { if (!reduce.matches) loadFilm() }, { once: true })
  watch.addEventListener('click', play)
  $('#again').addEventListener('click', play)
  for (const id of ['#compare-cases', '#skip', '#skip-frames']) $(id).addEventListener('click', () => compare())
  $('#toggle').addEventListener('click', () => { if (film.paused) film.play(); else film.pause() })
  seek.addEventListener('input', () => { film.currentTime = Math.min(Number(seek.value), LENGTH - .05) })
  $('#prev').addEventListener('click', () => { showFrame(frame - 1); if (frame === 0) $('#next').focus() })
  $('#next').addEventListener('click', () => { if (frame === FRAMES.length - 1) compare(); else showFrame(frame + 1) })
  $('#on-list').addEventListener('change', applyRule)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (state === 'film' || state === 'frames') && attending()) compare()
  })
  // Pause once the film is really off screen; observer entries can be stale while the layout changes.
  new IntersectionObserver(() => {
    const { top, bottom } = $('#screen').getBoundingClientRect()
    if (state === 'film' && (bottom < 20 || top > innerHeight - 20)) film.pause()
  }, { threshold: [0, .1] }).observe($('#screen'))
  reduce.addEventListener('change', () => { if (reduce.matches && state === 'film') compare({ follow: false }) })
  stacked.addEventListener('change', () => {
    if (!still.hidden) showStill(still.dataset.name)
    if (stage.hasAttribute('data-loading')) { loadFilm(); film.play().catch(() => {}); return }
    if (state !== 'film') { film.pause(); film.removeAttribute('src'); return }
    const at = film.currentTime, wasPaused = film.paused
    loadFilm()
    film.currentTime = at
    if (!wasPaused) film.play()
  })

  applyRule()
  if (location.hash === '#compare') compare({ follow: false })
}
