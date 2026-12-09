// Inner pages: a quiet version of the homepage sky behind the content (mist stipple, stars, a faint
// aurora, slowly rising runes), plus the arrival and leaving animations. Plain 2D canvas at ~30fps:
// the pages are for reading, so this stays light and dim.
import { RUNES } from "../lib/runes.js"

const root = document.documentElement
const animate = root.classList.contains("sky-js") // set inline before paint unless reduced motion

// ---------- noise ----------
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm = (x, y) => 0.55 * noise(x, y) + 0.3 * noise(x * 2.1 + 5.2, y * 2.1 + 1.3) + 0.15 * noise(x * 4.3 + 9.1, y * 4.3 + 3.7)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---------- text decode: headings resolve out of glyph noise, and dissolve back when leaving ----------
const GLYPHS = "/\\|_-=+*:;<>#%&"
const targets = [...document.querySelectorAll("[data-decode]")].map((el, n) => {
  const reveal = el.closest("[data-reveal]")
  const i = reveal ? parseFloat(getComputedStyle(reveal).getPropertyValue("--i")) || 0 : 0
  return { el, text: el.textContent, delay: 0.15 + i * 0.09, seed: n * 97 }
})
const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0]
function scramble(t, p) {
  // p = fraction resolved; each character settles at its own moment, roughly left to right
  const { text, seed } = t
  let out = ""
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === " ") { out += " "; continue }
    const at = (i / Math.max(1, text.length)) * 0.65 + hash(i, seed) * 0.35
    out += at < p ? c : glyph()
    // glyphs like "-" and "/" are line-break points; a word joiner keeps each word whole, so a long
    // heading wraps where the finished text does instead of jumping around while it scrambles
    if (i + 1 < text.length && text[i + 1] !== " ") out += "\u2060"
  }
  t.el.textContent = out
}
function runDecode(dir, dur, done) {
  // dir 1: noise -> text (arrival); dir -1: text -> noise (leaving)
  for (const t of targets) t.el.setAttribute("aria-label", t.text)
  const t0 = performance.now()
  const step = (now) => {
    const s = (now - t0) / 1000
    let busy = false
    for (const t of targets) {
      const local = dir > 0 ? (s - t.delay) / dur : s / dur
      const p = Math.min(1, Math.max(0, local))
      if (p < 1) busy = true
      scramble(t, dir > 0 ? p : 1 - p)
    }
    if (busy) requestAnimationFrame(step)
    else {
      if (dir > 0) for (const t of targets) { t.el.textContent = t.text; t.el.removeAttribute("aria-label") }
      done && done()
    }
  }
  requestAnimationFrame(step)
}

if (animate) {
  for (const t of targets) scramble(t, 0)
  requestAnimationFrame(() => {
    root.classList.add("sky-in")
    runDecode(1, 0.65)
  })

  // leaving: dissolve the headings and fade the page, then go
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]")
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (a.target && a.target !== "_self") return
    const url = new URL(a.href, location.href)
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return
    e.preventDefault()
    if (root.classList.contains("sky-out")) return
    root.classList.remove("sky-in")
    root.classList.add("sky-out")
    runDecode(-1, 0.3)
    setTimeout(() => { location.href = a.href }, 380)
  })
  // back/forward cache: restore the finished page
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return
    root.classList.remove("sky-out")
    root.classList.add("sky-in")
    for (const t of targets) { t.el.textContent = t.text; t.el.removeAttribute("aria-label") }
  })
}

// ---------- contents: mark the section being read ----------
const toc = [...document.querySelectorAll("[data-toc] a[href^='#']")]
const sections = toc.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
if (toc.length) {
  let queued = false
  const update = () => {
    queued = false
    let current = 0
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) current = i })
    toc.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")))
  }
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update) } }, { passive: true })
  update()
}

// ---------- portraits drawn in characters; the photo shows through on hover ----------
const RAMP = " .:-=+*#%@"
for (const fig of document.querySelectorAll("[data-ascii]")) {
  const img = fig.querySelector("img")
  const area = img.parentElement // the box the photo fills; the characters fill the same box
  const pre = document.createElement("pre")
  pre.className = "sky-ascii"
  pre.setAttribute("aria-hidden", "true")
  const text = document.createElement("span") // measured and stretched to fill the box exactly
  pre.append(text)
  area.append(pre)
  const COLS = 96
  let rows = 0
  const build = () => {
    const box = area.getBoundingClientRect()
    if (!box.width || !img.naturalWidth) return
    rows = Math.round(COLS * (box.height / box.width) * 0.5) // a character cell is about twice as tall as wide
    const c = document.createElement("canvas")
    c.width = COLS; c.height = rows
    const x = c.getContext("2d", { willReadFrequently: true })
    // crop like object-fit: cover
    const want = box.width / box.height, have = img.naturalWidth / img.naturalHeight
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0
    if (have > want) { sw = sh * want; sx = (img.naturalWidth - sw) / 2 } else { sh = sw / want; sy = (img.naturalHeight - sh) * 0.3 }
    // zoom in a little toward the face (upper middle of a head-and-shoulders portrait)
    const zoom = parseFloat(fig.dataset.ascii) || 1
    sx += (sw - sw / zoom) / 2; sy += (sh - sh / zoom) * 0.25; sw /= zoom; sh /= zoom
    x.drawImage(img, sx, sy, sw, sh, 0, 0, COLS, rows)
    const d = x.getImageData(0, 0, COLS, rows).data
    const lum = new Float32Array(COLS * rows)
    let lo = 1, hi = 0
    for (let i = 0; i < lum.length; i++) {
      const v = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255
      lum[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v)
    }
    // Brightness alone loses dark hair against a dark backdrop, so also mark how far each
    // cell's colour is from the backdrop (taken from the top corners, which are backdrop).
    const corner = []
    for (let r = 0; r < 3; r++) for (const col of [0, 1, 2, COLS - 3, COLS - 2, COLS - 1]) corner.push((r * COLS + col) * 4)
    const bg = [0, 1, 2].map(k => corner.map(i => d[i + k]).sort((a, b) => a - b)[corner.length >> 1])
    const away = i => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]) / 255
    const span = Math.max(0.01, hi - lo)
    const tBg = ((0.3 * bg[0] + 0.59 * bg[1] + 0.11 * bg[2]) / 255 - lo) / span
    // local average, so curls can be drawn from their highlights and shadows
    const near = new Float32Array(COLS * rows)
    for (let r = 0; r < rows; r++) for (let col = 0; col < COLS; col++) {
      let s = 0, n = 0
      for (let dr = -1; dr <= 1; dr++) for (let dc = -2; dc <= 2; dc++) {
        const rr = r + dr, cc = col + dc
        if (rr < 0 || cc < 0 || rr >= rows || cc >= COLS) continue
        s += lum[rr * COLS + cc]; n++
      }
      near[r * COLS + col] = s / n
    }
    let out = ""
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < COLS; col++) {
        const i = r * COLS + col
        const t = (lum[i] - lo) / span
        // hair: colour unlike the backdrop and no brighter than it (skin shadows are brighter, so the face is left alone)
        const hair = smooth(0.025, 0.12, away(i)) * (1 - smooth(tBg + 0.03, tBg + 0.12, t))
        const strand = Math.min(0.8, Math.max(0.06, 0.36 + 8 * (lum[i] - near[i]) / span))
        const v = Math.max(smooth(0.2, 1, t), hair * strand)
        out += RAMP[Math.min(RAMP.length - 1, Math.floor(Math.pow(v, 0.85) * RAMP.length))]
      }
      out += "\n"
    }
    text.textContent = out
    fit()
  }
  // Fonts differ in how wide a character is (and browsers may clamp tiny sizes), so set a
  // nominal size, measure what was actually drawn, then scale it to the box on both axes.
  const fit = () => {
    if (!rows) return
    const w = area.clientWidth, h = area.clientHeight
    text.style.transform = ""
    pre.style.fontSize = `${w / COLS / 0.6}px`
    pre.style.lineHeight = `${h / rows}px`
    const tw = text.offsetWidth, th = text.offsetHeight
    if (tw && th) text.style.transform = `scale(${w / tw}, ${h / th})`
  }
  if (img.complete) build()
  else img.addEventListener("load", build, { once: true })
  new ResizeObserver(fit).observe(area)
  document.fonts?.ready.then(fit)
  fig.addEventListener("click", () => fig.classList.toggle("sky-ascii-photo"))
}

// ---------- the sky ----------
const canvas = document.getElementById("sky-canvas")
const g = canvas && canvas.getContext("2d")
if (g) {
  const CW = 8, CH = 15
  let W = 0, H = 0, cols = 0, rows = 0, dpr = 1
  const VIOLET = [168, 146, 236], GREEN = [147, 217, 183]
  const mix = (t) => VIOLET.map((v, i) => Math.round(v + (GREEN[i] - v) * t))
  const runes = []
  let time = 20, last = performance.now(), nextRune = 0, tick = 0

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1)
    W = innerWidth; H = innerHeight
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    cols = Math.ceil(W / CW); rows = Math.ceil(H / CH)
  }

  function spawnRune(anywhere) {
    const keys = Object.keys(RUNES)
    runes.push({
      key: keys[(Math.random() * keys.length) | 0],
      x: Math.random() * W,
      y: anywhere ? H * (0.3 + Math.random() * 0.7) : H * (0.6 + Math.random() * 0.45),
      vy: 8 + Math.random() * 10,
      size: 10 + Math.random() * 6,
      age: anywhere ? Math.random() * 4 : 0,
      life: 7 + Math.random() * 4,
      hue: Math.random(),
    })
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = "#0a0c0f"
    g.fillRect(0, 0, W, H)
    g.font = `600 12px "Cascadia Mono","JetBrains Mono",Consolas,"SF Mono",Menlo,monospace`
    g.textBaseline = "top"

    // collect characters by colour bucket so the canvas changes fillStyle only a few times
    const buckets = new Map()
    const add = (key, style, ch, x, y) => {
      let b = buckets.get(key)
      if (!b) buckets.set(key, (b = { style, items: [] }))
      b.items.push(ch, x, y)
    }
    const flick = Math.floor(time * 0.7)
    // the reading column (matches .sky-main's width) gets only a trace of mist
    const colL = (W - Math.min(1120, W - 48)) / 2, colR = W - colL
    for (let r = 0; r < rows; r++) {
      const yt = r / rows
      // mist: heaviest along the bottom, a little up the right edge, thin over the reading column
      const wy = 0.12 + 0.88 * smooth(0.45, 1, yt)
      // aurora: a wavering hem near the top with rays reaching upward
      for (let c = 0; c < cols; c++) {
        const x = c / cols
        const px = c * CW, outside = Math.max(colL - px, px - colR, 0)
        const side = smooth(0, 160, outside)
        const wx = (wy + 0.3 * smooth(0.7, 1, x) * smooth(0.2, 0.8, yt)) * (0.18 + 0.82 * side)
        const w = fbm(c * 0.03 + time * 0.03, r * 0.06 - time * 0.01)
        const f = fbm(c * 0.045 + w * 1.4 - time * 0.05, r * 0.085 + w * 0.6)
        const d = smooth(0.5, 0.82, f) * wx
        const h1 = hash(c * 7 + flick, r * 13 + 1)
        if (d > 0.05 && h1 < d * 0.9) {
          const ch = d < 0.2 ? "." : d < 0.32 ? ":" : d < 0.48 ? "~" : "*"
          const hue = noise(c * 0.02 + 3, r * 0.04 - time * 0.02) > 0.5 ? 1 : 0
          const a = Math.min(4, Math.floor(d * 9))
          const rgb = mix(hue * 0.75)
          add(`m${hue}${a}`, `rgba(${rgb},${(0.07 + a * 0.05).toFixed(2)})`, ch, c * CW, r * CH)
          continue
        }
        if (yt < 0.3) {
          const base = 0.11 + 0.035 * Math.sin(x * 4 + time * 0.12) + 0.025 * Math.sin(x * 9 - time * 0.19)
          const dy = yt - base
          const band = dy > 0 ? Math.exp((-dy * dy) / 0.0009) : Math.exp((-dy * dy) / 0.012)
          const rays = (0.35 + 0.65 * noise(c * 0.22, time * 0.5)) * (0.5 + 0.5 * noise(c * 0.04 - time * 0.08, 2))
          const au = band * rays * smooth(0.3, 0.62, fbm(x * 1.8 - time * 0.02, 7)) * 1.4
          if (au > 0.14 && hash(c * 3 + Math.floor(time * 0.6), r * 5 + 9) < 0.3 * smooth(0.14, 0.8, au)) {
            const ch = au < 0.3 ? "." : au < 0.45 ? "'" : au < 0.6 ? ":" : "|"
            const a = Math.min(3, Math.floor(au * 5))
            const rgb = mix(smooth(0.02, 0.14, yt) < 0.5 ? 1 : 0.15)
            add(`a${rgb}${a}`, `rgba(${rgb},${(0.1 + a * 0.06).toFixed(2)})`, ch, c * CW, r * CH)
            continue
          }
        }
        // stars
        const s = hash(c * 31 + 5, r * 17 + 3)
        if (s > 0.9965) {
          const tw = 0.45 + 0.55 * Math.sin(time * 1.7 + s * 900)
          const a = Math.max(0, Math.min(3, Math.floor(tw * 4)))
          add(`s${a}`, `rgba(160,156,190,${(0.12 + a * 0.12).toFixed(2)})`, s > 0.9985 ? "*" : "+", c * CW, r * CH)
        }
      }
    }
    for (const b of buckets.values()) {
      g.fillStyle = b.style
      const it = b.items
      for (let i = 0; i < it.length; i += 3) g.fillText(it[i], it[i + 1], it[i + 2])
    }

    // runes rising through the mist
    g.lineCap = "round"
    g.lineJoin = "round"
    for (const r of runes) {
      const k = r.age / r.life
      const a = Math.sin(Math.PI * Math.min(1, k)) * 0.42
      const rgb = mix(r.hue)
      g.strokeStyle = `rgba(${rgb},${a.toFixed(3)})`
      g.lineWidth = 1.3
      const y = r.y - r.age * r.vy, bw = r.size * 0.62
      g.beginPath()
      for (const [x1, y1, x2, y2] of RUNES[r.key]) {
        g.moveTo(r.x + x1 * bw, y + y1 * r.size)
        g.lineTo(r.x + x2 * bw, y + y2 * r.size)
      }
      g.stroke()
    }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!document.hidden && (tick++ & 1) === 0) {
      time += dt * 2
      for (const r of runes) r.age += dt * 2
      for (let i = runes.length - 1; i >= 0; i--) if (runes[i].age > runes[i].life) runes.splice(i, 1)
      if (time > nextRune && runes.length < 8) { spawnRune(false); nextRune = time + 1.2 + Math.random() * 1.6 }
      draw()
    }
    requestAnimationFrame(frame)
  }

  resize()
  for (let i = 0; i < 5; i++) spawnRune(true)
  draw()
  addEventListener("resize", () => { resize(); draw() })
  if (animate) requestAnimationFrame(frame)
}
