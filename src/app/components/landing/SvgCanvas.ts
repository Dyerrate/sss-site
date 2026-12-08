/**
 * Just enough of a 2D canvas context to record what SpaceMesh draws and write
 * it out as SVG.
 *
 * The share image (app/opengraph-image.tsx) is drawn on the server, where there
 * is no canvas. Handing SpaceMesh one of these instead lets the image show the
 * hero's own plane, drawn by the same code, rather than a copy of it.
 *
 * Only the calls SpaceMesh makes are supported. Transforms are ignored, because
 * the plane is laid out at a pixel density of 1 and its transform is always the
 * identity. clearRect always clears everything, which is the only way SpaceMesh
 * uses it.
 */

const TAU = Math.PI * 2

/** Coordinates to a tenth of a pixel, opacities and offsets to a thousandth. */
const px = (n: number) => String(Math.round(n * 10) / 10)
const unit = (n: number) => String(Math.round(n * 1000) / 1000)

/** "rgba(r,g,b,a)" to an SVG colour and a separate opacity, which every SVG renderer reads. */
function splitColor(color: string): [string, number] {
  const match = color.match(/^rgba?\(([^)]+)\)$/)
  if (!match) return [color, 1]
  const [r, g, b, a = "1"] = match[1].split(",").map((part) => part.trim())
  return [`rgb(${r},${g},${b})`, Number(a)]
}

class SvgRadialGradient {
  private readonly stops: string[] = []

  constructor(
    readonly id: string,
    private readonly circles: string,
  ) {}

  addColorStop(offset: number, color: string) {
    const [rgb, alpha] = splitColor(color)
    const opacity = alpha < 1 ? ` stop-opacity="${unit(alpha)}"` : ""
    this.stops.push(`<stop offset="${unit(offset)}" stop-color="${rgb}"${opacity}/>`)
  }

  toString() {
    return `<radialGradient id="${this.id}" gradientUnits="userSpaceOnUse" ${this.circles}>${this.stops.join("")}</radialGradient>`
  }
}

type Paint = string | SvgRadialGradient

type DrawState = {
  fillStyle: Paint
  strokeStyle: Paint
  lineWidth: number
  lineJoin: string
  globalAlpha: number
  clip: string | null
}

export class SvgCanvas {
  private state: DrawState = {
    fillStyle: "#000",
    strokeStyle: "#000",
    lineWidth: 1,
    lineJoin: "miter",
    globalAlpha: 1,
    clip: null,
  }
  private readonly saved: DrawState[] = []
  private readonly defs: (string | SvgRadialGradient)[] = []
  private readonly body: string[] = []
  private path: string[] = []
  private hasPoint = false
  private pointX = 0
  private pointY = 0
  /** Runs of fillRect in one colour are written as a single path. */
  private rects: { paint: string; d: string[] } | null = null
  private nextId = 0

  // ── State ────────────────────────────────────────────────────────────────

  get fillStyle() {
    return this.state.fillStyle
  }
  set fillStyle(paint: Paint) {
    this.state.fillStyle = paint
  }
  get strokeStyle() {
    return this.state.strokeStyle
  }
  set strokeStyle(paint: Paint) {
    this.state.strokeStyle = paint
  }
  get lineWidth() {
    return this.state.lineWidth
  }
  set lineWidth(width: number) {
    this.state.lineWidth = width
  }
  get lineJoin() {
    return this.state.lineJoin
  }
  set lineJoin(join: string) {
    this.state.lineJoin = join
  }
  get globalAlpha() {
    return this.state.globalAlpha
  }
  set globalAlpha(alpha: number) {
    this.state.globalAlpha = alpha
  }

  save() {
    this.saved.push({ ...this.state })
  }
  restore() {
    const state = this.saved.pop()
    if (state) this.state = state
  }

  setTransform() {}

  clearRect() {
    this.defs.length = 0
    this.body.length = 0
    this.rects = null
  }

  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) {
    const gradient = new SvgRadialGradient(
      `m${this.nextId++}`,
      `fx="${px(x0)}" fy="${px(y0)}" fr="${px(r0)}" cx="${px(x1)}" cy="${px(y1)}" r="${px(r1)}"`,
    )
    this.defs.push(gradient)
    return gradient
  }

  // ── Paths ────────────────────────────────────────────────────────────────

  beginPath() {
    this.path = []
    this.hasPoint = false
  }

  moveTo(x: number, y: number) {
    this.path.push(`M${px(x)} ${px(y)}`)
    this.hasPoint = true
    this.pointX = x
    this.pointY = y
  }

  lineTo(x: number, y: number) {
    this.path.push(`${this.hasPoint ? "L" : "M"}${px(x)} ${px(y)}`)
    this.hasPoint = true
    this.pointX = x
    this.pointY = y
  }

  closePath() {
    this.path.push("Z")
  }

  arc(x: number, y: number, r: number, start: number, end: number, counterclockwise = false) {
    const startX = x + r * Math.cos(start)
    const startY = y + r * Math.sin(start)
    // Like a canvas, join the arc to wherever the path already is.
    const joined = this.hasPoint && Math.abs(startX - this.pointX) < 0.05 && Math.abs(startY - this.pointY) < 0.05
    if (!joined) this.lineTo(startX, startY)

    const sweep = counterclockwise ? 0 : 1
    let turn = counterclockwise ? start - end : end - start
    if (turn >= TAU) {
      // A whole circle is two half circles: SVG cannot draw an arc back to where it began.
      const oppositeX = x - r * Math.cos(start)
      const oppositeY = y - r * Math.sin(start)
      this.path.push(
        `A${px(r)} ${px(r)} 0 1 ${sweep} ${px(oppositeX)} ${px(oppositeY)}`,
        `A${px(r)} ${px(r)} 0 1 ${sweep} ${px(startX)} ${px(startY)}`,
      )
      this.pointX = startX
      this.pointY = startY
      return
    }
    turn = ((turn % TAU) + TAU) % TAU
    const endX = x + r * Math.cos(end)
    const endY = y + r * Math.sin(end)
    this.path.push(`A${px(r)} ${px(r)} 0 ${turn > Math.PI ? 1 : 0} ${sweep} ${px(endX)} ${px(endY)}`)
    this.pointX = endX
    this.pointY = endY
  }

  clip() {
    const id = `m${this.nextId++}`
    this.defs.push(`<clipPath id="${id}"><path d="${this.path.join("")}"/></clipPath>`)
    this.state.clip = id
  }

  // ── Drawing ──────────────────────────────────────────────────────────────

  stroke() {
    if (!this.path.length) return
    const [paint, alpha] = this.paint(this.state.strokeStyle)
    const opacity = alpha < 1 ? ` stroke-opacity="${unit(alpha)}"` : ""
    const join = this.state.lineJoin === "miter" ? "" : ` stroke-linejoin="${this.state.lineJoin}"`
    this.emit(
      `<path d="${this.path.join("")}" fill="none" stroke="${paint}"${opacity} stroke-width="${unit(this.state.lineWidth)}"${join}${this.extras()}/>`,
    )
  }

  fill() {
    if (!this.path.length) return
    const [paint, alpha] = this.paint(this.state.fillStyle)
    const opacity = alpha < 1 ? ` fill-opacity="${unit(alpha)}"` : ""
    this.emit(`<path d="${this.path.join("")}" fill="${paint}"${opacity}${this.extras()}/>`)
  }

  fillRect(x: number, y: number, width: number, height: number) {
    const { fillStyle } = this.state
    if (typeof fillStyle !== "string") {
      this.emit(
        `<rect x="${px(x)}" y="${px(y)}" width="${px(width)}" height="${px(height)}" fill="url(#${fillStyle.id})"${this.extras()}/>`,
      )
      return
    }
    const key = `${fillStyle}|${this.state.globalAlpha}|${this.state.clip}`
    if (this.rects?.paint !== key) {
      this.flushRects()
      this.rects = { paint: key, d: [] }
    }
    this.rects.d.push(`M${px(x)} ${px(y)}h${px(width)}v${px(height)}h${px(-width)}Z`)
  }

  /** The recording as a standalone SVG document, with optional markup under and over it. */
  toSvg(width: number, height: number, { under = "", over = "" } = {}) {
    this.flushRects()
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
      `<defs>${this.defs.join("")}</defs>${under}${this.body.join("")}${over}</svg>`
    )
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private paint(style: Paint): [string, number] {
    return typeof style === "string" ? splitColor(style) : [`url(#${style.id})`, 1]
  }

  /** Attributes every drawing call shares: the overall opacity and the clip. */
  private extras() {
    const { globalAlpha, clip } = this.state
    return `${globalAlpha < 1 ? ` opacity="${unit(globalAlpha)}"` : ""}${clip ? ` clip-path="url(#${clip})"` : ""}`
  }

  private emit(element: string) {
    this.flushRects()
    this.body.push(element)
  }

  private flushRects() {
    if (!this.rects) return
    const { paint, d } = this.rects
    this.rects = null
    const [style, alpha, clip] = paint.split("|")
    const [rgb, colourAlpha] = splitColor(style)
    const opacity = colourAlpha < 1 ? ` fill-opacity="${unit(colourAlpha)}"` : ""
    const overall = Number(alpha) < 1 ? ` opacity="${unit(Number(alpha))}"` : ""
    const clipped = clip !== "null" ? ` clip-path="url(#${clip})"` : ""
    this.body.push(`<path d="${d.join("")}" fill="${rgb}"${opacity}${overall}${clipped}/>`)
  }
}
