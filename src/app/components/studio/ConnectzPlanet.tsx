"use client"

import { animate, createTimeline, createTimer, onScroll, utils } from "animejs"
import { Planet, type Link } from "./Planet"
import { useAnimeScope } from "./useAnimeScope"

const RAD = Math.PI / 180

/** Seconds for one full turn when nobody is touching the planet. */
const DAY = 44
const REST = (Math.PI * 2) / DAY
/** The fastest a flick can spin it, in radians per second. */
const TOP_SPEED = 6
/** How many links can be in the air at once. */
const LINKS = 5
/** Milliseconds a link takes to cross, then how long it stays lit before it withdraws. */
const FLIGHT = 1500
const STAY = 900
/** The opening sweep from pole to pole: when it starts and how long it takes, in milliseconds. */
const SWEEP_AT = 350
const SWEEP = 1700
/** Longitude, in degrees east, facing the viewer when the planet first appears. */
const FIRST_VIEW = 20
/** The least time, in milliseconds, that one pair of names stays in the readout. */
const READ_TIME = 2600

/** For visitors who asked for less motion: one still view, and the links drawn on it. */
const STILL_VIEW = -12
const STILL_LINKS = [
  ["Lisbon", "New York"],
  ["Marrakech", "Rio de Janeiro"],
  ["Paris", "Cairo"],
  ["Rome", "Nairobi"],
  ["Istanbul", "Dubai"],
]

/** When the opening sweep reaches a latitude, in milliseconds from the start. The sweep eases in and out. */
const sweepReaches = (lat: number) => SWEEP_AT + (SWEEP * Math.acos(1 - (90 - lat) / 90)) / Math.PI

/**
 * The Connectz figure: Fig. 3 on the landing page, Fig. 2 on the Products page.
 * Connectz is for travelers, so the figure is the world they move through: a
 * dotted Earth that turns, with a link arcing from one destination to another
 * every time two travelers find each other. It can be dragged round.
 */
export default function ConnectzPlanet() {
  const root = useAnimeScope<HTMLDivElement>((scope, figure) => {
    const { reduce } = scope.matches
    const canvas = figure.querySelector<HTMLCanvasElement>(".sss-planet__canvas")!
    const readout = figure.querySelector<HTMLElement>(".sss-planet__link")!
    const names = [...figure.querySelectorAll<HTMLElement>(".sss-planet__name")]

    const planet = new Planet(canvas, LINKS)
    const { state, places, links } = planet

    const fit = () => {
      planet.resize(figure.clientWidth, figure.clientHeight)
      if (reduce) planet.render(0)
    }
    const resizeObserver = new ResizeObserver(fit)

    const name = (link: Link) => {
      names[0].textContent = places[link.from].name
      names[1].textContent = places[link.to].name
    }

    // ── Still version ───────────────────────────────────────────────────────
    if (reduce) {
      state.spin = -STILL_VIEW * RAD
      state.rim = state.scan = state.air = state.grid = 1
      places.forEach((place) => (place.pop = 1))
      STILL_LINKS.forEach(([from, to], index) => {
        planet.route(index, planet.find(from), planet.find(to))
        // Landed and lit, with the rings it sent out long gone.
        Object.assign(links[index], { head: 1, settle: 1, depart: 1, arrive: 1 })
      })
      name(links[0])
      readout.style.opacity = "1"
      fit()
      resizeObserver.observe(figure)
      return () => {
        resizeObserver.disconnect()
        readout.removeAttribute("style")
      }
    }

    fit()
    resizeObserver.observe(figure)
    state.spin = -FIRST_VIEW * RAD
    state.rate = REST

    // ── Arrival ─────────────────────────────────────────────────────────────
    // The outline draws round, then a sweep from the north pole down leaves the
    // land behind it. Each place pops in as the sweep passes its latitude.
    let open = false
    createTimeline({
      autoplay: onScroll({ target: figure, enter: "bottom-=22% top", repeat: false }),
      onComplete: () => {
        open = true
        figure.setAttribute("data-open", "")
      },
    })
      .add(state, { rim: [0, 1], duration: 1300, ease: "inOutQuart" }, 0)
      .add(state, { air: [0, 1], duration: 1500, ease: "outQuad" }, 0)
      .add(state, { grid: [0, 1], duration: 1200, ease: "outQuad" }, 250)
      .add(state, { scan: [0, 1], duration: SWEEP, ease: "inOutSine" }, SWEEP_AT)
      .add(
        places,
        {
          pop: [0, 1],
          duration: 800,
          ease: "outBack(2.6)",
          delay: (_place?: unknown, index = 0) => sweepReaches(places[index].lat),
        },
        0,
      )

    // ── Links ───────────────────────────────────────────────────────────────
    // One reusable timeline per link: out along the arc, a ring where it lands,
    // a moment lit, then the tail follows the head home.
    let namedAt = -Infinity
    const landed = (link: Link) => {
      // Only name a link the reader can watch land, and leave each pair up long enough to read.
      const inView = places[link.from].facing > 0 && places[link.to].facing > 0.2
      if (!inView || clock.currentTime - namedAt < READ_TIME) return
      namedAt = clock.currentTime
      name(link)
      animate(readout, { opacity: [0, 1], y: [8, 0], duration: 700, ease: "outExpo" })
    }
    const flights = links.map((link) =>
      createTimeline({ autoplay: false, onComplete: () => (link.live = false) })
        .add(link, { depart: [0, 1], duration: 1000, ease: "outQuart" }, 0)
        .add(link, { head: [0, 1], duration: FLIGHT, ease: "inOutSine" }, 0)
        .call(() => landed(link), FLIGHT)
        .add(link, { arrive: [0, 1], duration: 1500, ease: "outQuart" }, FLIGHT)
        .add(link, { settle: [0, 1], duration: 450, ease: "outQuad" }, FLIGHT)
        .add(link, { tail: [0, 1], duration: 1200, ease: "inOutSine" }, FLIGHT + STAY),
    )

    // ── Frame loop ──────────────────────────────────────────────────────────
    let held = false
    let before = 0
    let untilNext = 250
    const clock = createTimer({
      onUpdate: (timer) => {
        const now = timer.currentTime
        const step = utils.clamp(now - before, 0, 50)
        before = now

        if (!held) state.spin += state.rate * (step / 1000)
        planet.render(now / 1000)

        // Once the planet is all there, keep sending links out between places in view.
        if (!open) return
        untilNext -= step
        if (untilNext > 0) return
        untilNext = utils.random(380, 760)
        const free = links.findIndex((link) => !link.live)
        const pair = free < 0 ? null : planet.pick()
        if (!pair) return
        planet.route(free, pair[0], pair[1])
        flights[free].restart()
      },
    })

    // Nothing moves while the figure is off screen.
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        clock.resume()
        flights.forEach((flight, index) => links[index].live && flight.resume())
      } else {
        clock.pause()
        flights.forEach((flight) => flight.pause())
      }
    })
    visibility.observe(figure)

    // ── Dragging ────────────────────────────────────────────────────────────
    // The planet follows the pointer while it is held. Let go mid-swing and it
    // keeps that speed for a moment before easing back to its own.
    let pointer = -1
    let lastX = 0
    let lastMove = 0
    let swing = 0
    let turned = false
    let coast: ReturnType<typeof animate> | undefined

    const onDown = (event: PointerEvent) => {
      if (held || event.button !== 0) return
      held = true
      turned = false
      pointer = event.pointerId
      lastX = event.clientX
      lastMove = event.timeStamp
      swing = 0
      coast?.pause()
      canvas.setPointerCapture(pointer)
      figure.setAttribute("data-held", "")
    }
    const onMove = (event: PointerEvent) => {
      if (!held || event.pointerId !== pointer) return
      const turn = (event.clientX - lastX) / planet.radius
      const elapsed = event.timeStamp - lastMove
      if (turn === 0) return
      lastX = event.clientX
      lastMove = event.timeStamp
      turned = true
      state.spin += turn
      if (elapsed > 0) swing += ((turn / elapsed) * 1000 - swing) * 0.4
    }
    const onUp = (event: PointerEvent) => {
      if (!held || event.pointerId !== pointer) return
      held = false
      figure.removeAttribute("data-held")
      // A press that never moved, or a touch that turned into a scroll, changes nothing.
      if (!turned) {
        coast?.resume()
        return
      }
      figure.setAttribute("data-turned", "")
      // A pointer that had come to rest before letting go leaves the planet still.
      state.rate = event.timeStamp - lastMove > 90 ? 0 : utils.clamp(swing, -TOP_SPEED, TOP_SPEED)
      coast = animate(state, { rate: REST, duration: 2600, ease: "outQuart" })
    }
    canvas.addEventListener("pointerdown", onDown)
    canvas.addEventListener("pointermove", onMove)
    canvas.addEventListener("pointerup", onUp)
    canvas.addEventListener("pointercancel", onUp)

    return () => {
      resizeObserver.disconnect()
      visibility.disconnect()
      canvas.removeEventListener("pointerdown", onDown)
      canvas.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerup", onUp)
      canvas.removeEventListener("pointercancel", onUp)
      coast?.pause()
      readout.removeAttribute("style")
      for (const flag of ["data-open", "data-held", "data-turned"]) figure.removeAttribute(flag)
    }
  })

  return (
    <div ref={root} className="sss-planet">
      <canvas
        className="sss-planet__canvas"
        role="img"
        aria-label="The Earth as a globe of dots, turning slowly. Arcs of light cross it from one city to another as travelers connect."
      />
      <p className="sss-planet__link" aria-hidden="true">
        <span className="sss-planet__key">Connected</span>
        <span className="sss-planet__pair">
          <span className="sss-planet__name" />
          <span className="sss-planet__dash" />
          <span className="sss-planet__name" />
        </span>
      </p>
      <p className="sss-planet__hint" aria-hidden="true">
        Drag to turn
      </p>
    </div>
  )
}
