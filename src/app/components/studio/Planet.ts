/**
 * The Connectz planet: a dotted Earth on a 2D canvas, with links arcing
 * between places on it.
 *
 * Like the hero's mesh, the planet has no clock of its own. anime.js tweens the
 * plain numbers on `state`, on each place and on each link, and calls
 * `render()` once per frame.
 *
 * Coordinates: a point on the planet is a unit vector with y through the north
 * pole and, at spin 0, z pointing at the viewer through 0° longitude. `spin`
 * turns the planet about its own axis. The axis itself never moves: it is
 * tipped towards the viewer by PITCH and leans to the right by ROLL. The view
 * is orthographic, so a point is on the near side exactly when its z is
 * positive after turning.
 */

import { DESTINATIONS, isLand } from "./earth"

export type PlanetState = {
  /** Turn about the planet's own axis, in radians. It grows as the planet spins east. */
  spin: number
  /** Speed of that turn, in radians per second. */
  rate: number
  /** 0..1, how much of the outline has been drawn. */
  rim: number
  /** 0..1, the opening sweep from the north pole to the south. Land appears behind it. */
  scan: number
  /** 0..1, the planet's body and the haze around it. */
  air: number
  /** 0..1, the lines of latitude and longitude. */
  grid: number
}

export type Place = {
  name: string
  /** Position on the planet, as a unit vector. */
  x: number
  y: number
  z: number
  /** Latitude, in degrees. */
  lat: number
  /** 0..1, how far the marker has popped in. */
  pop: number
  /** Indexes of the places far enough away to draw an arc to, but not half a world away. */
  near: number[]
  /** How squarely the place faced the viewer in the last frame: 1 = dead centre, below 0 = far side. */
  facing: number
}

export type Link = {
  /** False while the link is waiting to be used. */
  live: boolean
  from: number
  to: number
  /** 0..1 along the arc: where its leading and trailing ends are. */
  head: number
  tail: number
  /** 0..1, the arc evening out once it has landed. */
  settle: number
  /** 0..1, the rings sent out where the link leaves and where it lands. */
  depart: number
  arrive: number
}

const TAU = Math.PI * 2
const RAD = Math.PI / 180

/** Connectz colours, as "r,g,b". */
const SKY = "71,181,221"
const MIST = [153, 214, 234]
const LEAF = [192, 223, 142]

/** The fixed tilt of the axis: towards the viewer, then leaning right. */
const PITCH = 17 * RAD
const ROLL = -13 * RAD
const [SIN_PITCH, COS_PITCH] = [Math.sin(PITCH), Math.cos(PITCH)]
const [SIN_ROLL, COS_ROLL] = [Math.sin(ROLL), Math.cos(ROLL)]

/** Where the light comes from, in view space: up, to the left, and in front. */
const LIGHT = [-0.5, 0.52, 0.69].map((n, _, v) => n / Math.hypot(...v))

/** How many straight pieces an arc is drawn with. */
const SEGMENTS = 44
/** Opacity steps for land, from the night side to full daylight. */
const LAND_ALPHA = [0.13, 0.25, 0.4, 0.57, 0.76, 0.95]
/** Links only join places at least this far apart, and at most this far, as angles at the centre. */
const NEAREST = 16 * RAD
const FARTHEST = 112 * RAD
/**
 * The planet's radius as a share of the canvas's shorter side, and how far down
 * the canvas its centre sits. Together they leave room for the tallest arc
 * below the planet and for the corner labels above it.
 */
const FILL = 0.36
const DROP = 0.53

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** Land as dots in rows along the parallels, `step` degrees apart. Flat x, y, z triples. */
const landCache = new Map<number, Float32Array>()
function landDots(step: number) {
  const cached = landCache.get(step)
  if (cached) return cached

  const dots: number[] = []
  for (let lat = -90 + step / 2, row = 0; lat < 90; lat += step, row++) {
    const [cos, sin] = [Math.cos(lat * RAD), Math.sin(lat * RAD)]
    const count = Math.max(1, Math.round((360 * cos) / step))
    for (let k = 0; k < count; k++) {
      // Every other row is shifted half a step so the dots do not line up in columns.
      const lon = -180 + ((k + (row % 2) * 0.5) / count) * 360
      if (isLand(lon, lat)) dots.push(cos * Math.sin(lon * RAD), sin, cos * Math.cos(lon * RAD))
    }
  }
  const land = Float32Array.from(dots)
  landCache.set(step, land)
  return land
}

/** Lines of longitude every 30° and of latitude every 30°, as closed loops of x, y, z triples. */
let gridCache: Float32Array[] | null = null
function gridLines() {
  if (gridCache) return gridCache
  const lines: number[][] = []
  // Each loop through both poles covers two opposite meridians.
  for (let lon = 0; lon < 180; lon += 30) {
    const line: number[] = []
    for (let a = 0; a <= 360; a += 5) {
      const cos = Math.cos(a * RAD)
      line.push(cos * Math.sin(lon * RAD), Math.sin(a * RAD), cos * Math.cos(lon * RAD))
    }
    lines.push(line)
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const [cos, sin] = [Math.cos(lat * RAD), Math.sin(lat * RAD)]
    const line: number[] = []
    for (let a = 0; a <= 360; a += 5) line.push(cos * Math.sin(a * RAD), sin, cos * Math.cos(a * RAD))
    lines.push(line)
  }
  gridCache = lines.map((line) => Float32Array.from(line))
  return gridCache
}

export class Planet {
  readonly state: PlanetState = { spin: 0, rate: 0, rim: 0, scan: 0, air: 0, grid: 0 }
  readonly places: Place[]
  readonly links: Link[]
  /** Radius of the planet on screen, in CSS pixels. */
  radius = 0

  private readonly ctx: CanvasRenderingContext2D
  private width = 0
  private height = 0
  private cx = 0
  private cy = 0
  /** The screen's pixel density when the canvas was last sized. */
  private density = 1
  private land: Float32Array = new Float32Array(0)
  // Per land dot, for the current frame: where it is, how big, and how bright (-1 = not drawn).
  private dotX = new Float32Array(0)
  private dotY = new Float32Array(0)
  private dotR = new Float32Array(0)
  private dotLevel = new Int8Array(0)
  // Per place, for the current frame: screen position, which way its ground tips, and how lit up it is.
  private readonly spotX: Float32Array
  private readonly spotY: Float32Array
  private readonly spotTilt: Float32Array
  private readonly spotFlash: Float32Array
  /** Each link's arc as x, y, z triples, already lifted off the surface. */
  private readonly paths: Float32Array[]
  // One arc's points for the current frame, and whether each can be seen.
  private readonly arcX = new Float32Array(SEGMENTS + 1)
  private readonly arcY = new Float32Array(SEGMENTS + 1)
  private readonly arcSeen = new Uint8Array(SEGMENTS + 1)
  // Spin for the current frame, and the last point passed through `turn`.
  private cosSpin = 1
  private sinSpin = 0
  private vx = 0
  private vy = 0
  private vz = 0

  constructor(
    private readonly canvas: HTMLCanvasElement,
    linkCount: number,
  ) {
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("2D canvas is not available")
    this.ctx = ctx

    this.places = DESTINATIONS.map(({ name, lon, lat }) => {
      const cos = Math.cos(lat * RAD)
      return {
        name,
        x: cos * Math.sin(lon * RAD),
        y: Math.sin(lat * RAD),
        z: cos * Math.cos(lon * RAD),
        lat,
        pop: 0,
        near: [],
        facing: -1,
      }
    })
    this.places.forEach((a, i) => {
      this.places.forEach((b, j) => {
        const apart = Math.acos(clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1))
        if (i !== j && apart >= NEAREST && apart <= FARTHEST) a.near.push(j)
      })
    })

    const count = this.places.length
    this.spotX = new Float32Array(count)
    this.spotY = new Float32Array(count)
    this.spotTilt = new Float32Array(count)
    this.spotFlash = new Float32Array(count)

    this.links = Array.from({ length: linkCount }, () => ({
      live: false,
      from: 0,
      to: 0,
      head: 0,
      tail: 0,
      settle: 0,
      depart: 0,
      arrive: 0,
    }))
    this.paths = this.links.map(() => new Float32Array((SEGMENTS + 1) * 3))
  }

  /** Fit the planet to a canvas of `width` x `height` CSS pixels. */
  resize(width: number, height: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.density = window.devicePixelRatio
    this.width = width
    this.height = height
    this.cx = width / 2
    this.cy = height * DROP
    this.radius = Math.min(width, height) * FILL
    this.canvas.width = Math.max(1, Math.round(width * dpr))
    this.canvas.height = Math.max(1, Math.round(height * dpr))
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // A small planet gets a coarser lattice, so its dots do not run together.
    this.land = landDots(this.radius >= 150 ? 2.4 : 3)
    const count = this.land.length / 3
    if (this.dotX.length !== count) {
      this.dotX = new Float32Array(count)
      this.dotY = new Float32Array(count)
      this.dotR = new Float32Array(count)
      this.dotLevel = new Int8Array(count)
    }
  }

  /** The index of a place, by name. */
  find(name: string) {
    return this.places.findIndex((place) => place.name === name)
  }

  /**
   * Choose two places to link, going by where they were in the last frame.
   * The first always faces the viewer. The second usually does too, but now
   * and then a link is allowed to head off over the horizon.
   */
  pick(): [number, number] | null {
    const { places, links } = this
    const any = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]
    const origins = places.flatMap((place, index) => (place.facing > 0.3 && place.pop > 0.5 ? [index] : []))
    const horizon = Math.random() < 0.8 ? 0.12 : -0.3

    // A place whose every neighbour is out of view or already linked to it gets passed over.
    for (let attempt = 0; attempt < 4 && origins.length; attempt++) {
      const from = any(origins)
      const reachable = places[from].near.filter(
        (to) =>
          places[to].facing > horizon &&
          !links.some(
            (link) => link.live && ((link.from === from && link.to === to) || (link.from === to && link.to === from)),
          ),
      )
      if (reachable.length) return [from, any(reachable)]
    }
    return null
  }

  /** Point a link at two places and lay its arc between them, ready to be animated from zero. */
  route(index: number, from: number, to: number) {
    const link = this.links[index]
    const path = this.paths[index]
    const a = this.places[from]
    const b = this.places[to]

    // The arc follows the great circle between the two, rising higher the further it has to go.
    const angle = Math.acos(clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1))
    const sin = Math.sin(angle) || 1
    const lift = 0.05 + 0.25 * Math.min(1, angle / FARTHEST)
    for (let i = 0, p = 0; i <= SEGMENTS; i++, p += 3) {
      const t = i / SEGMENTS
      const wa = Math.sin((1 - t) * angle) / sin
      const wb = Math.sin(t * angle) / sin
      const height = 1 + lift * Math.sin(Math.PI * t)
      path[p] = (a.x * wa + b.x * wb) * height
      path[p + 1] = (a.y * wa + b.y * wb) * height
      path[p + 2] = (a.z * wa + b.z * wb) * height
    }

    link.from = from
    link.to = to
    link.head = link.tail = link.settle = link.depart = link.arrive = 0
    link.live = true
  }

  /** Turn a point on the planet into view space. The result lands in vx, vy, vz. */
  private turn(x: number, y: number, z: number) {
    const x1 = x * this.cosSpin + z * this.sinSpin
    const z1 = z * this.cosSpin - x * this.sinSpin
    const y2 = y * COS_PITCH - z1 * SIN_PITCH
    this.vx = x1 * COS_ROLL - y2 * SIN_ROLL
    this.vy = x1 * SIN_ROLL + y2 * COS_ROLL
    this.vz = y * SIN_PITCH + z1 * COS_PITCH
  }

  /** Draw one frame. `time` is in seconds and only drives the markers' glimmer. */
  render(time: number) {
    const { ctx, state } = this
    // Dragged to a sharper or coarser screen, or zoomed: redo the canvas at the new density.
    if (window.devicePixelRatio !== this.density) this.resize(this.width, this.height)
    ctx.clearRect(0, 0, this.width, this.height)
    if (this.radius < 8) return

    this.cosSpin = Math.cos(state.spin)
    this.sinSpin = Math.sin(state.spin)
    // Line widths and marker sizes follow the planet's size, within reason.
    const unit = clamp(this.radius / 180, 0.62, 1.2)

    this.drawBody()
    this.drawGrid()
    this.drawLand()
    this.drawScan(unit)
    this.drawRim()

    this.placeSpots()
    // Far-side stretches of each arc go down first, as hidden lines. Markers sit
    // on the surface. The arcs fly over both.
    for (let i = 0; i < this.links.length; i++) if (this.links[i].live) this.drawArc(i, false, unit)
    this.drawSpots(time, unit)
    for (let i = 0; i < this.links.length; i++) if (this.links[i].live) this.drawArc(i, true, unit)
  }

  /** The haze around the planet and the shaded ball itself. */
  private drawBody() {
    const { ctx, cx, cy, radius: R } = this
    const air = this.state.air
    if (air <= 0.002) return

    // Both gradients are pulled towards the light, so the lit limb glows and the far one falls away.
    const hazeX = cx + LIGHT[0] * R * 0.12
    const hazeY = cy - LIGHT[1] * R * 0.12
    const haze = ctx.createRadialGradient(hazeX, hazeY, R * 0.86, cx, cy, R * 1.24)
    haze.addColorStop(0, `rgba(${SKY},${0.3 * air})`)
    haze.addColorStop(1, `rgba(${SKY},0)`)
    ctx.fillStyle = haze
    ctx.beginPath()
    ctx.arc(cx, cy, R * 1.24, 0, TAU)
    ctx.fill()

    const body = ctx.createRadialGradient(cx + LIGHT[0] * R * 0.62, cy - LIGHT[1] * R * 0.62, R * 0.04, cx, cy, R)
    body.addColorStop(0, `rgba(27,58,73,${air})`)
    body.addColorStop(0.55, `rgba(13,27,34,${air})`)
    body.addColorStop(1, `rgba(8,13,17,${air})`)
    ctx.fillStyle = body
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, TAU)
    ctx.fill()
  }

  /** The near half of every line of latitude and longitude. */
  private drawGrid() {
    const { ctx, cx, cy, radius: R } = this
    const grid = this.state.grid
    if (grid <= 0.002) return

    ctx.beginPath()
    for (const line of gridLines()) {
      let [px, py, pz] = [0, 0, 0]
      for (let i = 0; i < line.length; i += 3) {
        this.turn(line[i], line[i + 1], line[i + 2])
        const x = cx + R * this.vx
        const y = cy - R * this.vy
        const z = this.vz
        if (i === 0) {
          if (z > 0) ctx.moveTo(x, y)
        } else if (z > 0 && pz > 0) {
          ctx.lineTo(x, y)
        } else if (z > 0 || pz > 0) {
          // The line crosses the limb between these two points. Cut it there.
          const t = pz / (pz - z)
          const [mx, my] = [px + (x - px) * t, py + (y - py) * t]
          if (z > 0) {
            ctx.moveTo(mx, my)
            ctx.lineTo(x, y)
          } else {
            ctx.lineTo(mx, my)
          }
        }
        px = x
        py = y
        pz = z
      }
    }
    ctx.lineWidth = 1
    ctx.strokeStyle = `rgba(${MIST},${0.085 * grid})`
    ctx.stroke()
  }

  /** Land on the near side: one dot each, lit from the upper left. */
  private drawLand() {
    const { ctx, cx, cy, radius: R, land, dotX, dotY, dotR, dotLevel, cosSpin, sinSpin } = this
    const scan = this.state.scan
    if (scan <= 0.002) return

    const count = land.length / 3
    const size = clamp(R * 0.0071, 0.8, 1.5)
    const sweeping = scan < 0.999
    // The sweep is a parallel moving south. This is the height (sine of latitude) it has reached.
    const reached = Math.cos(Math.PI * scan)

    for (let k = 0, p = 0; k < count; k++, p += 3) {
      const x = land[p]
      const y = land[p + 1]
      const z = land[p + 2]
      dotLevel[k] = -1
      if (sweeping && y < reached) continue

      // Same sums as turn(), written out because this loop runs thousands of times a frame.
      const x1 = x * cosSpin + z * sinSpin
      const z1 = z * cosSpin - x * sinSpin
      const vz = y * SIN_PITCH + z1 * COS_PITCH
      if (vz <= 0.02) continue
      const y2 = y * COS_PITCH - z1 * SIN_PITCH
      const vx = x1 * COS_ROLL - y2 * SIN_ROLL
      const vy = x1 * SIN_ROLL + y2 * COS_ROLL

      let glow = 0.16 + 0.84 * Math.max(0, vx * LIGHT[0] + vy * LIGHT[1] + vz * LIGHT[2])
      // Land the sweep has only just passed flares, then settles.
      if (sweeping) glow += Math.max(0, 1 - (y - reached) / 0.3) * 0.8
      // Dots thin out to nothing right at the limb instead of piling up there.
      glow *= Math.min(1, vz * 5)

      dotLevel[k] = clamp(Math.floor(glow * LAND_ALPHA.length), 0, LAND_ALPHA.length - 1)
      dotX[k] = cx + R * vx
      dotY[k] = cy - R * vy
      dotR[k] = size * (0.6 + 0.4 * vz)
    }

    // One fill per brightness step.
    for (let level = 0; level < LAND_ALPHA.length; level++) {
      let any = false
      ctx.beginPath()
      for (let k = 0; k < count; k++) {
        if (dotLevel[k] !== level) continue
        ctx.moveTo(dotX[k] + dotR[k], dotY[k])
        ctx.arc(dotX[k], dotY[k], dotR[k], 0, TAU)
        any = true
      }
      if (!any) continue
      ctx.fillStyle = `rgba(${MIST},${LAND_ALPHA[level]})`
      ctx.fill()
    }
  }

  /** The bright parallel that sweeps the planet when it first appears. */
  private drawScan(unit: number) {
    const { ctx, cx, cy, radius: R } = this
    const scan = this.state.scan
    if (scan <= 0.002 || scan >= 0.998) return

    const height = Math.cos(Math.PI * scan)
    const reach = Math.sin(Math.PI * scan)
    ctx.beginPath()
    let [px, py, pz] = [0, 0, 0]
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * TAU
      this.turn(reach * Math.sin(a), height, reach * Math.cos(a))
      const x = cx + R * this.vx
      const y = cy - R * this.vy
      const z = this.vz
      if (i === 0) {
        if (z > 0) ctx.moveTo(x, y)
      } else if (z > 0 && pz > 0) {
        ctx.lineTo(x, y)
      } else if (z > 0 || pz > 0) {
        const t = pz / (pz - z)
        const [mx, my] = [px + (x - px) * t, py + (y - py) * t]
        if (z > 0) {
          ctx.moveTo(mx, my)
          ctx.lineTo(x, y)
        } else {
          ctx.lineTo(mx, my)
        }
      }
      px = x
      py = y
      pz = z
    }
    // Faint as it leaves one pole and as it closes on the other.
    const strength = Math.sqrt(reach)
    ctx.lineCap = "round"
    ctx.lineWidth = 6 * unit
    ctx.strokeStyle = `rgba(${SKY},${0.22 * strength})`
    ctx.stroke()
    ctx.lineWidth = 1.4 * unit
    ctx.strokeStyle = `rgba(226,244,251,${0.9 * strength})`
    ctx.stroke()
  }

  /** The outline. It draws itself round from the lit side. */
  private drawRim() {
    const { ctx, cx, cy, radius: R } = this
    const rim = this.state.rim
    if (rim <= 0.002) return

    const edge = ctx.createLinearGradient(
      cx + LIGHT[0] * R,
      cy - LIGHT[1] * R,
      cx - LIGHT[0] * R,
      cy + LIGHT[1] * R,
    )
    edge.addColorStop(0, `rgba(${MIST},0.72)`)
    edge.addColorStop(1, `rgba(${MIST},0.14)`)
    const start = Math.atan2(-LIGHT[1], LIGHT[0])
    ctx.beginPath()
    ctx.arc(cx, cy, R, start, start + rim * TAU)
    ctx.lineWidth = 1
    ctx.strokeStyle = edge
    ctx.stroke()
  }

  /** Work out where every place is this frame, and which ones a link has just lit up. */
  private placeSpots() {
    const { places, links, cx, cy, radius: R, spotX, spotY, spotTilt, spotFlash } = this
    for (let i = 0; i < places.length; i++) {
      const place = places[i]
      this.turn(place.x, place.y, place.z)
      place.facing = this.vz
      spotX[i] = cx + R * this.vx
      spotY[i] = cy - R * this.vy
      // The direction, on screen, in which the ground here tips away from the viewer.
      spotTilt[i] = Math.atan2(-this.vy, this.vx)
      spotFlash[i] = 0
    }
    // Both ends of a link stay lit from the moment it lands until its arc has withdrawn.
    for (const link of links) {
      if (!link.live) continue
      const flash = link.settle * (1 - link.tail)
      spotFlash[link.from] = Math.max(spotFlash[link.from], flash)
      spotFlash[link.to] = Math.max(spotFlash[link.to], flash)
    }
  }

  /** A circle lying flat on the ground at place `i`: an ellipse on screen. */
  private groundRing(i: number, radius: number) {
    const facing = this.places[i].facing
    this.ctx.beginPath()
    this.ctx.ellipse(this.spotX[i], this.spotY[i], radius * facing, radius, this.spotTilt[i], 0, TAU)
  }

  /** The markers for places on the near side, and the rings links leave on the ground. */
  private drawSpots(time: number, unit: number) {
    const { ctx, places, links, spotX, spotY, spotFlash } = this

    for (const link of links) {
      if (!link.live) continue
      if (link.depart > 0 && link.depart < 1 && places[link.from].facing > 0.05) {
        this.groundRing(link.from, unit * (4 + 13 * link.depart))
        ctx.lineWidth = 1
        ctx.strokeStyle = `rgba(${MIST},${0.6 * (1 - link.depart)})`
        ctx.stroke()
      }
      if (link.arrive > 0 && link.arrive < 1 && places[link.to].facing > 0.05) {
        this.groundRing(link.to, unit * (5 + 25 * link.arrive))
        ctx.lineWidth = 1.5
        ctx.strokeStyle = `rgba(${LEAF},${0.9 * (1 - link.arrive)})`
        ctx.stroke()
      }
    }

    for (let i = 0; i < places.length; i++) {
      const { facing, pop } = places[i]
      if (facing <= 0.03 || pop <= 0.01) continue

      // Blue at rest, green while a link made here is still up.
      const flash = spotFlash[i]
      const colour = MIST.map((channel, c) => Math.round(channel + (LEAF[c] - channel) * flash)).join(",")
      const alpha = Math.min(1, facing * 7) * Math.min(1, pop)
      const glimmer = 0.78 + 0.22 * Math.sin(time * 1.7 + i * 2.1)
      const core = unit * 2.2 * pop * (1 + 0.6 * flash)

      this.groundRing(i, unit * 6.2 * pop)
      ctx.lineWidth = 1
      ctx.strokeStyle = `rgba(${colour},${(0.4 + 0.5 * flash) * alpha * glimmer})`
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(spotX[i], spotY[i], core * 3.2, 0, TAU)
      ctx.fillStyle = `rgba(${colour},${(0.13 + 0.2 * flash) * alpha})`
      ctx.fill()

      ctx.beginPath()
      ctx.arc(spotX[i], spotY[i], core, 0, TAU)
      ctx.fillStyle = `rgba(${colour},${0.96 * alpha})`
      ctx.fill()
    }
  }

  /**
   * Draw the stretch of a link's arc between its tail and its head.
   * `front` picks which part: the part that can be seen, with the traveler at
   * its head, or the part hidden behind the planet, as a dashed line.
   */
  private drawArc(index: number, front: boolean, unit: number) {
    const link = this.links[index]
    const start = link.tail * SEGMENTS
    const end = link.head * SEGMENTS
    if (end - start < 0.01) return

    const { ctx, cx, cy, radius: R, arcX, arcY, arcSeen } = this
    const path = this.paths[index]
    for (let i = 0, p = 0; i <= SEGMENTS; i++, p += 3) {
      this.turn(path[p], path[p + 1], path[p + 2])
      arcX[i] = cx + R * this.vx
      arcY[i] = cy - R * this.vy
      // Hidden means behind the planet's centre and inside its outline.
      arcSeen[i] = this.vz >= 0 || this.vx * this.vx + this.vy * this.vy > 1 ? 1 : 0
    }
    // Screen position of a point part-way between two samples.
    const along = (at: number, xs: Float32Array) => {
      const i = Math.min(SEGMENTS - 1, Math.floor(at))
      return xs[i] + (xs[i + 1] - xs[i]) * (at - i)
    }
    const [tailX, tailY] = [along(start, arcX), along(start, arcY)]
    const [headX, headY] = [along(end, arcX), along(end, arcY)]

    // Walk from tail to head one sample at a time, keeping only the wanted stretches.
    ctx.beginPath()
    let [x, y, at] = [tailX, tailY, start]
    let drawing = false
    let any = false
    while (at < end) {
      const next = Math.min(end, Math.floor(at) + 1)
      const i = Math.min(SEGMENTS - 1, Math.floor(at))
      const nextX = arcX[i] + (arcX[i + 1] - arcX[i]) * (next - i)
      const nextY = arcY[i] + (arcY[i + 1] - arcY[i]) * (next - i)
      if ((arcSeen[i] === 1 && arcSeen[i + 1] === 1) === front) {
        if (!drawing) ctx.moveTo(x, y)
        ctx.lineTo(nextX, nextY)
        drawing = true
        any = true
      } else {
        drawing = false
      }
      x = nextX
      y = nextY
      at = next
    }

    // The arc dims a little as its tail catches up with its head.
    const fade = 1 - 0.45 * link.tail
    if (any && !front) {
      ctx.setLineDash([2 * unit, 4 * unit])
      ctx.lineCap = "butt"
      ctx.lineWidth = 1
      ctx.strokeStyle = `rgba(${SKY},${0.24 * fade})`
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (any && front) {
      // In flight the arc is a comet: bright at the head, gone at the tail. Landed, it evens out.
      const tailAlpha = (0.05 + 0.6 * link.settle) * fade
      const headAlpha = (1 - 0.3 * link.settle) * fade
      let stroke: CanvasGradient | string = `rgba(${SKY},${headAlpha})`
      if (Math.hypot(headX - tailX, headY - tailY) > 1) {
        stroke = ctx.createLinearGradient(tailX, tailY, headX, headY)
        stroke.addColorStop(0, `rgba(${SKY},${tailAlpha})`)
        stroke.addColorStop(1, `rgba(${SKY},${headAlpha})`)
      }
      ctx.lineCap = "round"
      ctx.lineWidth = 6.5 * unit
      ctx.strokeStyle = `rgba(${SKY},${0.12 * fade})`
      ctx.stroke()
      ctx.lineWidth = 1.8 * unit
      ctx.strokeStyle = stroke
      ctx.stroke()
    }

    // The traveler: a point of light at the head, until the link lands.
    const travelling = 1 - link.settle
    if (travelling <= 0.01) return
    const seen = arcSeen[Math.min(SEGMENTS, Math.round(end))] === 1
    if (seen !== front) return
    if (front) {
      ctx.beginPath()
      ctx.arc(headX, headY, 7 * unit, 0, TAU)
      ctx.fillStyle = `rgba(${SKY},${0.3 * travelling})`
      ctx.fill()
      ctx.beginPath()
      ctx.arc(headX, headY, 2.3 * unit, 0, TAU)
      ctx.fillStyle = `rgba(255,255,255,${0.96 * travelling})`
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.arc(headX, headY, 1.6 * unit, 0, TAU)
      ctx.fillStyle = `rgba(${SKY},${0.4 * travelling})`
      ctx.fill()
    }
  }
}
