/**
 * The plane of space in the hero: a diamond-shaped mesh on a 2D canvas.
 *
 * The mesh has no clock of its own. anime.js tweens the plain numbers on
 * `state` (and on each ripple) and calls `render()` once per frame, so the
 * canvas stays in step with every other animation on the page.
 *
 * Coordinates: grid space is (u, v), both running -half..half, with the origin
 * at the centre of the plane. On screen the plane is drawn as an axonometric
 * diamond whose horizontal diagonal is the section line A-A'. `tilt` squashes
 * the diamond towards that diagonal until the plane is seen edge-on.
 */

export type MeshState = {
  /** 1 = plan view (plane open), 0 = section view (plane edge-on). */
  tilt: number
  /** 0..1, how much of the plane has opened from its centre. */
  reveal: number
  /** Overall opacity. */
  alpha: number
  /** Multiplier on the idle swell. */
  swell: number
  /** Position of the well, in canvas CSS pixels. */
  wellX: number
  wellY: number
  /** How far the well is pressed in. 0 = flat, 1 = a full press. */
  wellDepth: number
}

export type MeshRipple = {
  u: number
  v: number
  /** Radius of the ring, in grid cells. */
  radius: number
  /** Strength, 1 = full height. */
  amp: number
}

const TAU = Math.PI * 2
const BONE = "242,237,230"
const EMBER = "254,84,48"
/** Opacity steps for mesh lines that have sunk (ember) or risen (bone). */
const SUNK_ALPHA = [0.22, 0.44, 0.7, 0.96]
const RISEN_ALPHA = [0.2, 0.36, 0.56]
/** Width of the well, in grid cells (standard deviation of the bell). */
const WELL_SPREAD = 2.7

export class SpaceMesh {
  readonly state: MeshState = {
    tilt: 1,
    reveal: 0,
    alpha: 1,
    swell: 1,
    wellX: 0,
    wellY: 0,
    wellDepth: 0,
  }
  readonly ripples: MeshRipple[] = []

  private readonly ctx: CanvasRenderingContext2D
  private width = 0
  private height = 0
  private cx = 0
  private cy = 0
  /** Vertices per side, and the grid distance from centre to edge. */
  private n = 0
  private half = 0
  /** Screen distance covered by one grid cell, per axis, at tilt 1. */
  private ax = 0
  private ay = 0
  /** Screen pixels for a full-depth well. */
  private depthPx = 40
  private X = new Float32Array(0)
  private Y = new Float32Array(0)
  private Z = new Float32Array(0)
  private level = new Int8Array(0)

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("2D canvas is not available")
    this.ctx = ctx
  }

  /**
   * Lay the plane out for a canvas of `width` x `height`, centred on `originY`.
   * `dpr` is the canvas's pixel density. The share image passes 1, since it
   * draws the plane on the server, where there is no screen to ask.
   */
  resize(width: number, height: number, originY: number, dpr = Math.min(window.devicePixelRatio || 1, 2)) {
    this.width = width
    this.height = height
    this.cx = width / 2
    this.cy = originY
    this.canvas.width = Math.max(1, Math.round(width * dpr))
    this.canvas.height = Math.max(1, Math.round(height * dpr))
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const compact = width < 768
    // The diamond is wider than the canvas so its left and right corners fall
    // outside the frame and the section line runs edge to edge.
    const halfWidth = width * (compact ? 0.86 : 0.62)
    const step = compact ? 15 : Math.min(30, Math.max(22, width / 54))
    const cells = Math.max(14, Math.round(halfWidth / step / 2) * 2)
    this.n = cells + 1
    this.half = cells / 2
    this.ax = halfWidth / cells

    // Keep the top and bottom corners inside the canvas.
    const room = Math.max(60, Math.min(originY, height - originY) - 14)
    this.ay = this.ax * Math.min(0.42, room / halfWidth)
    this.depthPx = compact ? 26 : 42

    const count = this.n * this.n
    if (this.X.length !== count) {
      this.X = new Float32Array(count)
      this.Y = new Float32Array(count)
      this.Z = new Float32Array(count)
      this.level = new Int8Array(count * 2)
    }
  }

  /** Half the height of the open diamond, in pixels. */
  get halfHeight() {
    return this.ay * this.half * 2
  }

  /** A ripple radius that is sure to have left the plane. */
  get reach() {
    return this.half * 2.9
  }

  /** Start a ripple at a canvas position. The caller animates and removes it. */
  spawnRipple(x: number, y: number, amp = 1): MeshRipple {
    const [u, v] = this.toGrid(x, y)
    const limit = this.half
    const ripple: MeshRipple = {
      u: Math.max(-limit, Math.min(limit, u)),
      v: Math.max(-limit, Math.min(limit, v)),
      radius: 0,
      amp,
    }
    this.ripples.push(ripple)
    return ripple
  }

  dropRipple(ripple: MeshRipple) {
    const index = this.ripples.indexOf(ripple)
    if (index >= 0) this.ripples.splice(index, 1)
  }

  /** Canvas position to grid position, ignoring relief. */
  private toGrid(x: number, y: number): [number, number] {
    // Edge-on the plane has no height to divide by, so stop short of zero.
    const tilt = Math.max(this.state.tilt, 0.25)
    const a = (x - this.cx) / this.ax
    const b = (y - this.cy) / (this.ay * tilt)
    return [(a + b) / 2, (b - a) / 2]
  }

  /** Draw one frame. `time` is in seconds. */
  render(time: number) {
    const { ctx, n, half, ax, cx, cy, X, Y, Z, level } = this
    const s = this.state
    ctx.clearRect(0, 0, this.width, this.height)
    if (!n || s.alpha <= 0.002 || s.reveal <= 0.002) return

    const ay = this.ay * s.tilt
    const [wu, wv] = this.toGrid(s.wellX, s.wellY)
    const wellPx = s.wellDepth * this.depthPx
    const wellFalloff = 1 / (2 * WELL_SPREAD * WELL_SPREAD)
    const swellPx = s.swell * this.depthPx * 0.085
    const ripplePx = this.depthPx * 0.3
    const ripples = this.ripples
    // Relief reads weaker from the side, so exaggerate it as the plane turns.
    const lift = 1 + (1 - s.tilt) * 0.5

    // 1. Heights and screen positions.
    let k = 0
    for (let j = 0; j < n; j++) {
      const v = j - half
      for (let i = 0; i < n; i++, k++) {
        const u = i - half

        let z =
          swellPx *
          (Math.sin(u * 0.42 + time * 0.9) * Math.cos(v * 0.37 - time * 0.62) +
            0.6 * Math.sin((u + v) * 0.23 + time * 0.4))

        const du = u - wu
        const dv = v - wv
        z -= wellPx * Math.exp(-(du * du + dv * dv) * wellFalloff)

        for (let r = 0; r < ripples.length; r++) {
          const ripple = ripples[r]
          const d = Math.hypot(u - ripple.u, v - ripple.v) - ripple.radius
          if (d > -4 && d < 4) {
            z += ripple.amp * ripplePx * Math.exp(-d * d * 0.5) * Math.cos(d * 1.8)
          }
        }

        // The frame is rigid: relief eases to nothing along the border, which
        // keeps the diamond's outline, and the section line, perfectly straight.
        const edge = (half - Math.max(Math.abs(u), Math.abs(v))) / 3
        if (edge < 1) z *= edge <= 0 ? 0 : edge * edge * (3 - 2 * edge)

        z *= lift
        Z[k] = z
        X[k] = cx + (u - v) * ax
        Y[k] = cy + (u + v) * ay - z
      }
    }

    ctx.save()
    ctx.globalAlpha = Math.min(1, s.alpha)

    // 2. During the intro the plane opens outwards from its centre.
    const opening = s.reveal < 0.999
    const openW = ax * half * 2 * s.reveal * 1.03
    const openH = ay * half * 2 * s.reveal * 1.03
    const openPath = () => {
      ctx.beginPath()
      ctx.moveTo(cx - openW, cy)
      ctx.lineTo(cx, cy - openH)
      ctx.lineTo(cx + openW, cy)
      ctx.lineTo(cx, cy + openH)
      ctx.closePath()
    }
    if (opening) {
      ctx.save()
      openPath()
      ctx.clip()
    }

    // 3. Light pooling at the bottom of the well. Near the rigid frame the well
    //    is shallower (see the edge easing above), so the light dims to match.
    const wellEdge = Math.max(0, Math.min(1, (half - Math.max(Math.abs(wu), Math.abs(wv))) / 3))
    const wellGlow = Math.min(1, s.wellDepth) * wellEdge * wellEdge * (3 - 2 * wellEdge)
    if (wellPx > 1 && wellGlow > 0.01) {
      const gx = cx + (wu - wv) * ax
      const gy = cy + (wu + wv) * ay + wellPx * lift * 0.7
      const radius = this.depthPx * (2 + s.wellDepth * 1.5)
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius)
      glow.addColorStop(0, `rgba(${EMBER},${0.26 * wellGlow})`)
      glow.addColorStop(1, `rgba(${EMBER},0)`)
      ctx.fillStyle = glow
      ctx.fillRect(gx - radius, gy - radius, radius * 2, radius * 2)
    }

    // 4. The mesh itself, in one path.
    ctx.lineWidth = 1
    ctx.lineJoin = "round"
    ctx.beginPath()
    for (let j = 0; j < n; j++) {
      let p = j * n
      ctx.moveTo(X[p], Y[p])
      for (let i = 1; i < n; i++) {
        p++
        ctx.lineTo(X[p], Y[p])
      }
    }
    for (let i = 0; i < n; i++) {
      ctx.moveTo(X[i], Y[i])
      for (let j = 1; j < n; j++) {
        const p = j * n + i
        ctx.lineTo(X[p], Y[p])
      }
    }
    ctx.strokeStyle = `rgba(${BONE},0.1)`
    ctx.stroke()

    // 5. The frame.
    const last = n - 1
    ctx.beginPath()
    ctx.moveTo(X[0], Y[0])
    ctx.lineTo(X[last], Y[last])
    ctx.lineTo(X[last * n + last], Y[last * n + last])
    ctx.lineTo(X[last * n], Y[last * n])
    ctx.closePath()
    ctx.strokeStyle = `rgba(${BONE},0.3)`
    ctx.stroke()

    // 6. Relief: sunk segments glow ember, raised ones catch the light.
    //    Each segment is sorted into a level first so every level is a single
    //    stroke. Segment index: [0, n*n) run along u, [n*n, 2*n*n) along v.
    const zMax = this.depthPx * lift
    const count = n * n
    const classify = (z: number) => {
      if (z < -1.4) return 1 + Math.min(3, Math.floor((-z / zMax) * 4))
      if (z > 1.4) return -(1 + Math.min(2, Math.floor((z / (zMax * 0.32)) * 3)))
      return 0
    }
    let lit = false
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const p = j * n + i
        const alongU = i < last ? classify((Z[p] + Z[p + 1]) * 0.5) : 0
        const alongV = j < last ? classify((Z[p] + Z[p + n]) * 0.5) : 0
        level[p] = alongU
        level[count + p] = alongV
        if (alongU || alongV) lit = true
      }
    }
    if (lit) {
      for (let l = -3; l <= 4; l++) {
        if (l === 0) continue
        ctx.beginPath()
        for (let p = 0; p < count; p++) {
          if (level[p] === l) {
            ctx.moveTo(X[p], Y[p])
            ctx.lineTo(X[p + 1], Y[p + 1])
          }
          if (level[count + p] === l) {
            ctx.moveTo(X[p], Y[p])
            ctx.lineTo(X[p + n], Y[p + n])
          }
        }
        ctx.lineWidth = l > 0 ? 1 + l * 0.14 : 1
        ctx.strokeStyle = l > 0 ? `rgba(${EMBER},${SUNK_ALPHA[l - 1]})` : `rgba(${BONE},${RISEN_ALPHA[-l - 1]})`
        ctx.stroke()
      }
      ctx.lineWidth = 1
    }

    // 7. Vertices: a faint lattice everywhere, embers where it has sunk.
    ctx.fillStyle = `rgba(${BONE},0.24)`
    for (let p = 0; p < count; p++) ctx.fillRect(X[p] - 0.5, Y[p] - 0.5, 1, 1)

    const sunk = zMax * 0.16
    ctx.fillStyle = `rgba(${EMBER},0.92)`
    ctx.beginPath()
    for (let p = 0; p < count; p++) {
      if (Z[p] < -sunk) {
        const r = 0.8 + Math.min(1, -Z[p] / zMax) * 1.6
        ctx.moveTo(X[p] + r, Y[p])
        ctx.arc(X[p], Y[p], r, 0, TAU)
      }
    }
    ctx.fill()

    if (opening) {
      ctx.restore()
      // The leading edge of the opening plane.
      openPath()
      ctx.strokeStyle = `rgba(${EMBER},${(1 - s.reveal) * 0.9})`
      ctx.lineWidth = 1.25
      ctx.stroke()
    }

    ctx.restore()
  }
}
