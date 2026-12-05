const STEP_MS = 6000

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function startTabs(root: HTMLElement) {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')]
  const shots = [...root.querySelectorAll<HTMLElement>('[data-shot]')]
  const pause = root.querySelector<HTMLButtonElement>('[data-pause]')
  const auto = !reducedMotion()
  let current = 0
  let paused = false
  let visible = false
  let timer = 0

  const schedule = () => {
    window.clearTimeout(timer)
    tabs.forEach((tab) => tab.classList.remove('run'))
    if (!auto || paused || !visible) return
    void tabs[current].offsetWidth
    tabs[current].classList.add('run')
    timer = window.setTimeout(() => select((current + 1) % tabs.length), STEP_MS)
  }

  const select = (index: number, focus = false) => {
    current = index
    tabs.forEach((tab, i) => {
      const on = i === index
      tab.setAttribute('aria-selected', String(on))
      tab.tabIndex = on ? 0 : -1
      if (on && focus) tab.focus()
    })
    panels.forEach((panel, i) => panel.classList.toggle('on', i === index))
    shots.forEach((shot, i) => shot.classList.toggle('on', i === index))
    schedule()
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index))
    tab.addEventListener('keydown', (event) => {
      const moves: Record<string, number> = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }
      if (!(event.key in moves)) return
      event.preventDefault()
      select(moves[event.key], true)
    })
  })

  if (pause && auto) {
    pause.hidden = false
    pause.addEventListener('click', () => {
      paused = !paused
      root.classList.toggle('is-paused', paused)
      pause.setAttribute('aria-label', paused ? 'Continuar a troca automática' : 'Pausar a troca automática')
      schedule()
    })
  }

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  }, { threshold: 0.35 })
  watcher.observe(root)
}

function startReveal(heading: HTMLElement) {
  const words = [...heading.querySelectorAll<HTMLElement>('.w')]
  const nudge = document.querySelector<HTMLElement>('[data-nudge]')
  let lit = -1
  let frame = 0

  const measure = () => {
    frame = 0
    const viewport = window.innerHeight
    const box = heading.getBoundingClientRect()
    const progress = (viewport * 0.85 - box.top) / (box.height + viewport * 0.35)
    const next = Math.round(Math.min(1, Math.max(0, progress)) * words.length)
    if (next === lit) return
    lit = next
    words.forEach((word, index) => word.classList.toggle('lit', index < lit))
    if (lit === words.length) nudge?.classList.add('nudge')
  }

  const request = () => {
    if (!frame) frame = window.requestAnimationFrame(measure)
  }

  heading.classList.add('is-revealing')
  measure()
  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', request)
}

function startStrike(panel: HTMLElement) {
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    panel.classList.add('seen')
    watcher.disconnect()
  }, { rootMargin: '0px 0px -25% 0px' })
  watcher.observe(panel)
}

export function startLanding() {
  const tabs = document.querySelector<HTMLElement>('[data-tabs]')
  if (tabs) startTabs(tabs)
  if (reducedMotion()) return
  const reveal = document.querySelector<HTMLElement>('[data-reveal]')
  if (reveal) startReveal(reveal)
  const strike = document.querySelector<HTMLElement>('[data-strike]')
  if (strike) startStrike(strike)
}
