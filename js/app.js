(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const T = window.T, LANGS = ['pt', 'en', 'es']
  document.documentElement.classList.add('js')
  const get = k => k.split('.').reduce((o, p) => o[p], T)
  let lang = 'pt'
  try {
    const q = new URLSearchParams(location.search).get('lang') || localStorage.getItem('borala-lang') || (navigator.language || 'pt').slice(0, 2)
    lang = LANGS.includes(q) ? q : (q === 'pt' ? 'pt' : 'en')
  } catch {}

  // horário (hora de Lisboa). 4 = quinta, fechado
  const slots = d => d === 4 ? [] : [[720, 900], [1140, d === 5 || d === 6 ? 1350 : 1320]]
  function lisboa() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]))
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: +p.hour * 60 + +p.minute, iso: `${p.year}-${p.month}-${p.day}` }
  }
  function status() {
    const n = lisboa(), open = slots(n.d).some(([a, b]) => n.m >= a && n.m < b)
    $$('.status').forEach(e => { e.textContent = get(open ? 'ui.aberto' : 'ui.agoraNao')[lang]; e.classList.toggle('open', open) })
    $$('.hours li').forEach(li => li.classList.toggle('hoje', +li.dataset.d === n.d))
  }

  function setLang(l) {
    lang = l
    document.documentElement.lang = l === 'pt' ? 'pt-PT' : l
    document.title = T.meta_title[l]
    $('meta[name=description]').content = T.meta_desc[l]
    $$('[data-t]').forEach(e => { e.textContent = get(e.dataset.t)[l] })
    $$('[data-carta]').forEach(e => { e.src = `img/carta-${l}.webp` })
    $$('.langs button').forEach(b => { b.classList.toggle('on', b.dataset.lang === l); b.setAttribute('aria-pressed', b.dataset.lang === l) })
    status()
  }
  setLang(lang)
  setInterval(status, 60000)

  const xmas = $('#natal')
  if (lisboa().iso > xmas.dataset.until) xmas.remove()

  // menu
  const nav = $('#nav'), burger = $('#burger'), top_ = $('#top')
  const menu = on => { nav.classList.toggle('on', on); nav.inert = !on; burger.setAttribute('aria-expanded', on); document.body.classList.toggle('lock', on) }
  burger.onclick = () => menu(!nav.classList.contains('on'))
  nav.addEventListener('click', e => {
    const a = e.target.closest('a'); if (a) menu(false)
    const b = e.target.closest('[data-lang]')
    if (b) { setLang(b.dataset.lang); try { localStorage.setItem('borala-lang', b.dataset.lang) } catch {} }
  })
  const onScroll = () => top_.classList.toggle('solid', scrollY > 40)
  addEventListener('scroll', onScroll, { passive: true }); onScroll()

  // visor de imagens
  const lb = $('#lb'), lbImg = $('img', lb)
  let group = [], idx = 0, last = null
  const show = () => { lbImg.src = group[idx]; lb.classList.remove('z'); $$('.ar', lb).forEach(a => a.hidden = group.length < 2) }
  function openLb(list, i, sheet) {
    last = document.activeElement; group = list; idx = i
    lb.classList.toggle('sheetmode', !!sheet); show(); lb.hidden = false; document.body.classList.add('lock'); $('.x', lb).focus({ preventScroll: true })
    $('.lb-scroll', lb).scrollTop = 0
  }
  const closeLb = () => { lb.hidden = true; document.body.classList.remove('lock'); last?.focus?.({ preventScroll: true }) }
  const step = d => { idx = (idx + d + group.length) % group.length; show() }
  $('.x', lb).onclick = closeLb
  $('.prev', lb).onclick = () => step(-1); $('.next', lb).onclick = () => step(1)
  lbImg.onclick = () => lb.classList.toggle('z')
  $('.lb-scroll', lb).onclick = e => { if (e.target !== lbImg) closeLb() }
  let sx = 0, sy = 0
  lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY }, { passive: true })
  lb.addEventListener('touchend', e => {
    if (lb.classList.contains('z') || group.length < 2 || e.changedTouches.length !== 1) return
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
  }, { passive: true })

  // reels
  const vw = $('#viewer'), vs = $('.vs', vw), vids = $$('video', vw), snd = $('.snd', vw)
  let cur = -1
  function play(i) {
    cur = i
    vids.forEach((v, j) => {
      if (Math.abs(j - i) <= 1 && !v.src) v.src = v.dataset.src
      if (j !== i) v.pause()
    })
    const v = vids[i]
    v.play().catch(() => { v.muted = true; snd.classList.add('off'); v.play().catch(() => {}) })
  }
  function openReel(i) {
    last = document.activeElement
    vw.hidden = false; document.body.classList.add('lock')
    vids.forEach(v => v.muted = false); snd.classList.remove('off')
    vs.scrollTop = i * vs.clientHeight; play(i)
  }
  function closeReel() { vw.hidden = true; cur = -1; vids.forEach(v => v.pause()); document.body.classList.remove('lock'); last?.focus?.({ preventScroll: true }) }
  $('.x', vw).onclick = closeReel
  snd.onclick = () => { const m = !snd.classList.contains('off'); snd.classList.toggle('off', m); vids.forEach(v => v.muted = m) }
  const go = d => vs.scrollTo({ top: (cur + d) * vs.clientHeight, behavior: 'smooth' })
  $$('.vnav', vw).forEach(b => b.onclick = () => go(+b.dataset.step))
  document.addEventListener('keydown', e => { if (!vw.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); go(e.key === 'ArrowDown' ? 1 : -1) } })
  addEventListener('resize', () => { if (!vw.hidden && cur >= 0) vs.scrollTop = cur * vs.clientHeight })
  vids.forEach(v => v.onclick = () => v.paused ? v.play() : v.pause())
  vs.addEventListener('scroll', () => {
    if (vw.hidden) return
    const i = Math.round(vs.scrollTop / vs.clientHeight)
    if (i !== cur && i >= 0 && i < vids.length) play(i)
  }, { passive: true })
  document.addEventListener('visibilitychange', () => { if (document.hidden) vids.forEach(v => v.pause()) })

  // reserva
  const res = $('#reserva'), rd = $('#r-d'), rh = $('#r-h'), rp = $('#r-p'), sms = $('#r-sms'), warn = $('.warn', res)
  const fmt = m => `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  function times() {
    const d = new Date(rd.value + 'T12:00').getDay(), keep = rh.value
    const s = slots(isNaN(d) ? 1 : d), out = []
    s.forEach(([a, b]) => { for (let m = a; m <= b - 45; m += 30) out.push(fmt(m)) })
    rh.replaceChildren(...out.map(t => new Option(t)))
    rh.value = out.includes(keep) ? keep : (out.includes('20:00') ? '20:00' : out[0] || '')
    warn.hidden = d !== 4
    sms.hidden = d === 4
    link()
  }
  function link() {
    const [y, mo, da] = rd.value.split('-'), when = da ? `${da}/${mo}` : ''
    const msg = { pt: `Olá! Queria reservar mesa para ${rp.value}, dia ${when} às ${rh.value}. Obrigado!`, en: `Hi! I'd like a table for ${rp.value} on ${when} at ${rh.value}. Thank you!`, es: `¡Hola! Quería reservar mesa para ${rp.value}, el ${when} a las ${rh.value}. ¡Gracias!` }[lang]
    sms.href = 'sms:+351935178292?&body=' + encodeURIComponent(msg)
  }
  rd.onchange = times; rh.onchange = link; rp.onchange = link
  function openRes() {
    last = document.activeElement
    menu(false)
    const n = lisboa(); rd.min = n.iso
    if (!rd.value) { const t = new Date(n.iso + 'T12:00'); if (t.getDay() === 4) t.setDate(t.getDate() + 1); rd.value = t.toLocaleDateString('sv') }
    times(); res.hidden = false; document.body.classList.add('lock'); $('.x', res).focus({ preventScroll: true })
  }
  const closeRes = () => { res.hidden = true; document.body.classList.remove('lock'); last?.focus?.({ preventScroll: true }) }
  $('.x', res).onclick = closeRes
  res.addEventListener('click', e => { if (e.target === res) closeRes() })

  function activate(e) {
    const o = e.target.closest('[data-open]')
    if (o) {
      menu(false)
      if (o.dataset.open === 'carta') openLb([`img/carta-${lang}.webp`], 0, true); else openRes()
      return true
    }
    const z = e.target.closest('[data-zoom]')
    if (z) {
      const list = z.dataset.group ? $$(`[data-group="${z.dataset.group}"]`) : [z]
      openLb(list.map(n => n.dataset.zoom), list.indexOf(z), z.closest('#natal')); return true
    }
    const r = e.target.closest('[data-reel]')
    if (r) { openReel(+r.dataset.reel); return true }
  }
  document.addEventListener('click', activate)
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('figure[tabindex]') && activate(e)) e.preventDefault()
    if (e.key === 'Escape') { if (!lb.hidden) closeLb(); else if (!vw.hidden) closeReel(); else if (!res.hidden) closeRes(); else menu(false) }
    if (!lb.hidden && group.length > 1) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1) }
  })

  // carris com pontinhos; no PC arrastam-se com o rato
  $$('.rail').forEach(rail => {
    const dots = rail.nextElementSibling, items = [...rail.children]
    dots.replaceChildren(...items.map(() => document.createElement('i')))
    const upd = () => {
      const max = rail.scrollWidth - rail.clientWidth
      dots.hidden = max < 8
      const i = max > 0 ? Math.round(rail.scrollLeft / max * (items.length - 1)) : 0
      ;[...dots.children].forEach((d, j) => d.classList.toggle('on', j === i))
    }
    rail.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); addEventListener('load', upd); upd()
    let down = null, moved = false
    rail.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = { x: e.clientX, s: rail.scrollLeft }; moved = false } })
    addEventListener('pointermove', e => {
      if (!down) return
      if (Math.abs(e.clientX - down.x) > 6) { moved = true; rail.style.scrollSnapType = 'none'; rail.scrollLeft = down.s - (e.clientX - down.x) }
    })
    addEventListener('pointerup', () => { down = null; rail.style.scrollSnapType = '' })
    rail.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false } }, true)
  })

  // aparecer ao fazer scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' })
  $$('.rv').forEach(e => io.observe(e))

  // demo: barreiras simples contra cópia
  document.addEventListener('contextmenu', e => e.preventDefault())
  document.addEventListener('dragstart', e => e.preventDefault())
  document.addEventListener('copy', e => { if (e.target.closest?.('input,select')) return; e.clipboardData.setData('text/plain', 'Demo · Franco Brito'); e.preventDefault() })
})()
