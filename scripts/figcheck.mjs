// 図の重なり・はみ出し・すき間の点検（実機に近い字幅で）
//
//   npm run figcheck                 … 全部の図・全コマ
//   npm run figcheck -- S3Basics     … 名前を指定
//   npm run figcheck:stress          … 文字の間隔を 0.03em 広げる（Mac のヒラギノは英字が Noto Sans JP より少し広いので、その余裕も見る）
//
// 字幅：Noto Sans JP（scripts/lib/realfont.mjs）。動きを減らす設定で /figures/<名前> を開き、アニメは全コマを調べる。
// 調べること（SVG の座標で。字は黒い部分のおおよその範囲＝インクの箱で比べる）
//   文字と文字が重なる／線・枠・見本の四角・矢印が文字にかかる（後から描いた不透明な札が線を隠している所は除く）／
//   文字が後から描いた図形に隠れる／図の外へはみ出す／枠の中の左右の余白が 3 未満／文字と線が 2 未満まで近い（上下左右）／
//   入れ子の枠の線どうしが 2.5 未満でくっつく
// 意図した描き方（取り消し線など）は scripts/figcheck-allow.json に図の名前・種類・文字で登録して除く。
// 結果：test-results/figcheck/report.json と、指摘のあるコマの画像（赤枠＝指摘の場所）。指摘があれば終了コード 1
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIGURE_NAMES } from '../src/figures/specs.ts'
import { launchBrowser, realFontCss, routeRealFont, startDevServer } from './lib/realfont.mjs'

const ROOT = new URL('../', import.meta.url).pathname
const STRESS = process.env.STRESS === '1'
const OUT = join(ROOT, 'test-results', STRESS ? 'figcheck-stress' : 'figcheck') + '/'
mkdirSync(OUT, { recursive: true })
const allow = JSON.parse(readFileSync(join(ROOT, 'scripts/figcheck-allow.json'), 'utf8'))
const allowed = (name, issue) => allow.some((a) => a.figure === name && issue.type.startsWith(a.type) && issue.a.includes(a.text))

const names = process.argv.slice(2).length ? process.argv.slice(2) : FIGURE_NAMES
const { css, files } = realFontCss()
const { server, url } = await startDevServer()
const browser = await launchBrowser()
const report = {}
let total = 0
try {
  for (const name of names) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
    await routeRealFont(page, files)
    await page.goto(`${url}/figures/${name}`, { waitUntil: 'networkidle' })
    await page.addStyleTag({ content: css + (STRESS ? '\nsvg text { letter-spacing: 0.03em !important; }' : '') })
    const settle = async () => {
      await page.waitForTimeout(250)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(150)
    }
    await settle()
    const next = page.getByRole('button', { name: '1コマ進む' })
    const hasNext = (await next.count()) > 0
    const frames = []
    for (let i = 0; i < 14; i++) {
      if (i > 0) {
        if (!hasNext || (await next.first().isDisabled())) break
        await next.first().click()
        await settle()
      }
      const hasSvg = await page.evaluate(() => !!document.querySelector('main svg[role="img"]'))
      if (!hasSvg) break // 計算ツール（SVG の図でない）は調べない
      const issues = (await page.evaluate(analyze)).filter((x) => !allowed(name, x))
      if (issues.length) {
        await page.evaluate((boxes) => {
          const svg = document.querySelector('main svg[role="img"]')
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
          g.setAttribute('id', '__issues')
          for (const b of boxes) {
            const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
            r.setAttribute('x', b.x1 - 2)
            r.setAttribute('y', b.y1 - 2)
            r.setAttribute('width', b.x2 - b.x1 + 4)
            r.setAttribute('height', b.y2 - b.y1 + 4)
            r.setAttribute('fill', 'none')
            r.setAttribute('stroke', 'red')
            r.setAttribute('stroke-width', '1.5')
            g.appendChild(r)
          }
          svg.appendChild(g)
        }, issues.map((x) => x.box))
        await page.locator('main svg[role="img"]').first().screenshot({ path: `${OUT}${name}-${i + 1}.png` })
        await page.evaluate(() => document.getElementById('__issues')?.remove())
      }
      frames.push({ frame: i + 1, issues: issues.map(({ box, ...rest }) => ({ ...rest, at: box })) })
    }
    const count = frames.reduce((n, f) => n + f.issues.length, 0)
    total += count
    report[name] = { frames: frames.filter((f) => f.issues.length), count }
    if (count) console.log(`${name}: ${count} 件`)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 1))
console.log(`${STRESS ? '余裕の点検' : '点検'}：${names.length} 種のうち ${Object.values(report).filter((r) => r.count).length} 種に ${total} 件（${OUT}report.json）`)
process.exit(total ? 1 : 0)

// ---- ページの中で動かす点検 -------------------------------------------------------------------
function analyze() {
  const svg = document.querySelector('main svg[role="img"]')
  if (!svg) return [{ type: 'no-svg', box: { x1: 0, y1: 0, x2: 0, y2: 0 } }]
  const vb = svg.viewBox.baseVal
  const rootInv = svg.getCTM().inverse()
  const toRoot = (el) => rootInv.multiply(el.getCTM())
  const skipAncestor = (el) => el.closest('defs, marker, pattern, clipPath, mask, symbol, #__issues')
  const effOpacity = (el) => {
    let o = 1
    for (let e = el; e && e !== svg.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0
      o *= parseFloat(cs.opacity)
    }
    return o
  }
  // 描く順（文書の順）
  const order = new Map()
  let n = 0
  const walker = document.createTreeWalker(svg, NodeFilter.SHOW_ELEMENT)
  for (let e = walker.currentNode; e; e = walker.nextNode()) order.set(e, n++)

  const desc = (el) => {
    const tag = el.tagName.toLowerCase()
    const near = el.parentElement?.querySelector('text')?.textContent?.trim().slice(0, 14)
    const attrs = ['x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r']
      .filter((a) => el.hasAttribute(a))
      .map((a) => `${a}=${Math.round(parseFloat(el.getAttribute(a)))}`)
      .join(' ')
    return `${tag}${attrs ? ' ' + attrs : ''}${near ? `（近くの文字「${near}」）` : ''}`
  }

  // ---- 文字 ----
  const texts = []
  for (const t of svg.querySelectorAll('text')) {
    if (skipAncestor(t)) continue
    const s = t.textContent.trim()
    if (!s) continue
    const op = effOpacity(t)
    if (op < 0.15) continue
    const fs = parseFloat(getComputedStyle(t).fontSize) || 13
    const b = t.getBBox()
    if (!b.width) continue
    // インクの箱：Noto Sans JP は 1 行の箱が上 1.16em・下 0.288em。字の黒い部分はおよそ ベースライン−0.88em〜＋0.12em
    const lines = Math.max(1, Math.round(b.height / (fs * 1.448)))
    const top = b.y + 0.28 * fs
    const bottom = b.y + b.height - 0.168 * fs
    const m = toRoot(t)
    const pts = [
      new DOMPoint(b.x, top), new DOMPoint(b.x + b.width, top),
      new DOMPoint(b.x, bottom), new DOMPoint(b.x + b.width, bottom),
    ].map((p) => p.matrixTransform(m))
    const box = {
      x1: Math.min(...pts.map((p) => p.x)), x2: Math.max(...pts.map((p) => p.x)),
      y1: Math.min(...pts.map((p) => p.y)), y2: Math.max(...pts.map((p) => p.y)),
    }
    texts.push({ el: t, s: s.slice(0, 30), box, fs, lines, ord: order.get(t) })
  }

  // ---- 図形 ----
  const shapes = []
  for (const el of svg.querySelectorAll('rect, line, polyline, polygon, path, circle, ellipse')) {
    if (skipAncestor(el)) continue
    const cs = getComputedStyle(el)
    const op = effOpacity(el)
    if (op < 0.15) continue
    const sw = cs.stroke !== 'none' ? parseFloat(cs.strokeWidth) || 1 : 0
    const strokeVis = cs.stroke !== 'none' && sw > 0 && parseFloat(cs.strokeOpacity) * op > 0.2
    const fillVis = cs.fill !== 'none' && parseFloat(cs.fillOpacity) * op > 0.2
    if (!strokeVis && !fillVis) continue
    const opaqueFill = cs.fill !== 'none' && parseFloat(cs.fillOpacity) * op >= 0.9
    let len = 0
    try {
      len = el.getTotalLength()
    } catch {
      continue
    }
    if (!len) continue
    const m = toRoot(el)
    const step = Math.max(1, Math.min(2, len / 400))
    const pts = []
    for (let d = 0; d <= len; d += step) pts.push(el.getPointAtLength(d).matrixTransform(m))
    const bb = el.getBBox()
    const corners = [
      new DOMPoint(bb.x, bb.y), new DOMPoint(bb.x + bb.width, bb.y),
      new DOMPoint(bb.x, bb.y + bb.height), new DOMPoint(bb.x + bb.width, bb.y + bb.height),
    ].map((p) => p.matrixTransform(m))
    const box = {
      x1: Math.min(...corners.map((p) => p.x)) - sw / 2, x2: Math.max(...corners.map((p) => p.x)) + sw / 2,
      y1: Math.min(...corners.map((p) => p.y)) - sw / 2, y2: Math.max(...corners.map((p) => p.y)) + sw / 2,
    }
    const markerEnd = cs.markerEnd && cs.markerEnd !== 'none'
    const markerStart = cs.markerStart && cs.markerStart !== 'none'
    // 矢印の先：線の端から 11 の範囲を太さ 10 の箱として扱う
    const heads = []
    if (markerEnd || markerStart) {
      const ends = []
      if (markerEnd) ends.push([el.getPointAtLength(len), el.getPointAtLength(Math.max(0, len - 11))])
      if (markerStart) ends.push([el.getPointAtLength(0), el.getPointAtLength(Math.min(len, 11))])
      for (const [tip, back] of ends) {
        const a = tip.matrixTransform(m), c = back.matrixTransform(m)
        heads.push({ x1: Math.min(a.x, c.x) - 5, x2: Math.max(a.x, c.x) + 5, y1: Math.min(a.y, c.y) - 5, y2: Math.max(a.y, c.y) + 5 })
      }
    }
    shapes.push({ el, pts, box, sw: strokeVis ? sw : 0, strokeVis, fillVis, opaqueFill, heads, ord: order.get(el), m })
  }

  const inter = (a, b) => Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 0 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 0
  const inBox = (p, b, pad = 0) => p.x > b.x1 - pad && p.x < b.x2 + pad && p.y > b.y1 - pad && p.y < b.y2 + pad
  // a から上へ、b と共通の祖先の手前までの不透明度の積（同じ薄いまとまりの中なら、まとまりの不透明度は関係ない）
  const opacityBelowCommon = (a, b) => {
    let o = 1
    for (let e = a; e && !e.contains(b); e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity)
    return o
  }
  const covered = (p, from, to, lineEl) => {
    // from より後・to より前に描いた不透明な図形が、点 p を覆っているか（文字の下地の札など）
    for (const o of shapes) {
      if (!o.fillVis || o.ord <= from || o.ord >= to) continue
      const cs = getComputedStyle(o.el)
      if (lineEl && parseFloat(cs.fillOpacity) * opacityBelowCommon(o.el, lineEl) < 0.9) continue
      if (!lineEl && !o.opaqueFill) continue
      if (!inBox(p, o.box)) continue
      const lp = p.matrixTransform(o.m.inverse())
      try {
        if (o.el.isPointInFill(lp)) return true
      } catch {}
    }
    return false
  }

  const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  tmp.style.fill = 'var(--fig-bg)'
  svg.appendChild(tmp)
  const bgFill = getComputedStyle(tmp).fill
  tmp.remove()
  const issues = []
  const seen = new Set()
  const push = (type, a, b, box, extra = {}) => {
    const key = `${type}|${a}|${b}`
    if (seen.has(key)) return
    seen.add(key)
    issues.push({ type, a, b, box: { x1: +box.x1.toFixed(1), y1: +box.y1.toFixed(1), x2: +box.x2.toFixed(1), y2: +box.y2.toFixed(1) }, ...extra })
  }
  const union = (a, b) => ({ x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) })

  // 1 文字どうし
  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i].box, c = texts[j].box
      const ox = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1)
      const oy = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1)
      if (ox > 1 && oy > 1) push('文字と文字が重なる', texts[i].s, texts[j].s, union(a, c), { ox: +ox.toFixed(1) })
    }

  // 2・3 文字と図形
  for (const t of texts) {
    for (const s of shapes) {
      if (!inter(t.box, { x1: s.box.x1 - 1, y1: s.box.y1 - 1, x2: s.box.x2 + 1, y2: s.box.y2 + 1 })) continue
      // 2a 図形の輪郭（線）が文字の箱を通る
      if (s.strokeVis || s.fillVis) {
        const pad = s.strokeVis ? Math.max(0, s.sw / 2 - 0.3) : 0
        const inner = { x1: t.box.x1 + 0.6, y1: t.box.y1 + 0.6, x2: t.box.x2 - 0.6, y2: t.box.y2 - 0.6 }
        let hits = 0
        let hitPt = null
        for (const p of s.pts) {
          if (!inBox(p, inner, pad)) continue
          // 図形が文字より先に描かれ、間に不透明な札があれば隠れている
          if (s.ord < t.ord && covered(p, s.ord, t.ord, s.el)) continue
          // 塗りだけの図形の輪郭は、文字がその中に収まっていれば問題ない（この点は文字の箱の中にある＝はみ出している）
          hits++
          hitPt = p
          if (hits >= 2) break
        }
        if (hits >= 2) {
          const kind = s.el.tagName.toLowerCase()
          const label = kind === 'line' || kind === 'polyline' || (kind === 'path' && !s.fillVis) ? '線が文字を通る' : '文字が図形の縁にかかる'
          push(s.ord > t.ord ? `${label}（図形が上）` : label, t.s, desc(s.el), union(t.box, { x1: hitPt.x - 2, y1: hitPt.y - 2, x2: hitPt.x + 2, y2: hitPt.y + 2 }))
        }
      }
      // 2b 矢印の先が文字に刺さる・触れる
      for (const h of s.heads) {
        if (inter(t.box, h)) {
          const ctr = { x: (h.x1 + h.x2) / 2, y: (h.y1 + h.y2) / 2 }
          if (s.ord < t.ord && covered(new DOMPoint(ctr.x, ctr.y), s.ord, t.ord, s.el)) continue
          push('矢印の先が文字に触れる', t.s, desc(s.el), union(t.box, h))
        }
      }
      // 3 文字の後に描いた不透明な図形が、文字を隠す
      if (s.opaqueFill && s.ord > t.ord) {
        const b = t.box
        const probes = [
          [0.5, 0.5], [0.15, 0.5], [0.85, 0.5], [0.5, 0.25], [0.5, 0.75],
        ].map(([fx, fy]) => new DOMPoint(b.x1 + (b.x2 - b.x1) * fx, b.y1 + (b.y2 - b.y1) * fy))
        let cov = 0
        for (const p of probes) {
          try {
            if (s.el.isPointInFill(p.matrixTransform(s.m.inverse()))) cov++
          } catch {}
        }
        // 文字が自分の札の上ではなく、札の下に描かれている
        if (cov >= 2) push('文字が後から描いた図形に隠れる', t.s, desc(s.el), t.box)
      }
    }
    // 5 枠の中の余白が狭い：文字を囲むいちばん内側の四角（線か塗りが見える rect）の左右の縁まで 3 未満
    {
      let inner = null
      for (const s of shapes) {
        if (s.el.tagName.toLowerCase() !== 'rect') continue
        // 縁が見える四角だけ（線がある、または背景と違う色で塗った四角）。背景色の下地の札は縁が見えないので除く
        if (!s.strokeVis && getComputedStyle(s.el).fill === bgFill) continue
        const bx = s.box
        const inside = t.box.x1 >= bx.x1 - 0.5 && t.box.x2 <= bx.x2 + 0.5 && t.box.y1 >= bx.y1 - 0.5 && t.box.y2 <= bx.y2 + 0.5
        if (!inside) continue
        const area = (bx.x2 - bx.x1) * (bx.y2 - bx.y1)
        if (!inner || area < inner.area) inner = { s, area }
      }
      if (inner) {
        const bx = inner.s.box
        const sw = inner.s.sw
        const gap = Math.min(t.box.x1 - bx.x1, bx.x2 - t.box.x2) - sw
        if (gap < 3 && (bx.x2 - bx.x1) < (vb.width * 0.95)) push('枠の中の余白が狭い', t.s, `${desc(inner.s.el)} 余白 ${gap.toFixed(1)}`, t.box)
      }
    }
    // 6 文字と線が近すぎる（上下左右とも）：見える図形の輪郭が、文字の箱の外 0〜2 の所を通る（重なりは 2 で数える）
    {
      const NEAR = 2
      const near = new Map()
      for (const s of shapes) {
        if (!s.strokeVis && !(s.fillVis && getComputedStyle(s.el).fill !== bgFill)) continue
        if (!inter({ x1: t.box.x1 - NEAR - 2, y1: t.box.y1 - NEAR - 2, x2: t.box.x2 + NEAR + 2, y2: t.box.y2 + NEAR + 2 }, s.box)) continue
        // 丸・楕円・パスの中に置いた文字（番号の丸など）は、字の箱の角が輪郭に近くても字そのものは離れているので除く
        const tag = s.el.tagName.toLowerCase()
        if (tag === 'circle' || tag === 'ellipse' || (tag === 'path' && s.fillVis)) {
          const c = new DOMPoint((t.box.x1 + t.box.x2) / 2, (t.box.y1 + t.box.y2) / 2)
          try {
            if (s.el.isPointInFill(c.matrixTransform(s.m.inverse()))) continue
          } catch {}
        }
        const pad = s.strokeVis ? s.sw / 2 : 0
        let best = Infinity
        let bp = null
        for (const p of s.pts) {
          const dx = Math.max(t.box.x1 - p.x, 0, p.x - t.box.x2)
          const dy = Math.max(t.box.y1 - p.y, 0, p.y - t.box.y2)
          const d = Math.hypot(dx, dy) - pad
          if (d <= 0) { best = Infinity; break } // 重なりは 2 で数える
          if (d < best) { best = d; bp = p }
        }
        if (best < NEAR && bp) {
          if (s.ord < t.ord && covered(bp, s.ord, t.ord, s.el)) continue
          near.set(desc(s.el), { d: best, p: bp })
        }
      }
      for (const [k, v] of near) push('文字と線が近すぎる', t.s, `${k} すき間 ${v.d.toFixed(1)}`, union(t.box, { x1: v.p.x - 2, y1: v.p.y - 2, x2: v.p.x + 2, y2: v.p.y + 2 }))
    }
    // 4 図の外へのはみ出し
    const b = t.box
    if (b.x1 < vb.x - 0.5 || b.y1 < vb.y - 0.5 || b.x2 > vb.x + vb.width + 0.5 || b.y2 > vb.y + vb.height + 0.5)
      push('図の外へはみ出す', t.s, '', b)
  }
  // 7 枠と枠の線がくっつく：線のある四角どうしで、片方がもう片方の中にあり、どれかの辺が 2.5 未満まで近い（線が二重に見える）
  const rects = shapes.filter((s) => s.el.tagName.toLowerCase() === 'rect' && s.strokeVis && (s.box.x2 - s.box.x1) < vb.width * 0.98)
  for (let i = 0; i < rects.length; i++)
    for (let j = 0; j < rects.length; j++) {
      if (i === j) continue
      const a = rects[i].box, b = rects[j].box // a が外、b が内
      if (!(b.x1 >= a.x1 - 0.5 && b.x2 <= a.x2 + 0.5 && b.y1 >= a.y1 - 0.5 && b.y2 <= a.y2 + 0.5)) continue
      if ((b.x2 - b.x1) * (b.y2 - b.y1) >= (a.x2 - a.x1) * (a.y2 - a.y1) * 0.98) continue
      const gaps = [b.x1 - a.x1, a.x2 - b.x2, b.y1 - a.y1, a.y2 - b.y2]
      const g = Math.min(...gaps)
      // 4 辺とも近いのは同じ箱を重ねて描いたもの（強調の重ね描きなど）なので除く
      if (g < 2.5 && Math.max(...gaps) > 4) push('枠と枠の線がくっつく', desc(rects[j].el), `${desc(rects[i].el)} すき間 ${g.toFixed(1)}`, b)
    }
  return issues
}
