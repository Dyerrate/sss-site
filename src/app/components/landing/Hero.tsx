"use client"

import { animate, createAnimatable, createTimeline, createTimer, onScroll, stagger } from "animejs"
import TransitionLink from "@/app/components/TransitionLink"
import { ArrowDown } from "@/app/components/studio/icons"
import { scrollToSection } from "@/app/components/studio/reveal"
import { useAnimeScope } from "@/app/components/studio/useAnimeScope"
import { SpaceMesh } from "./SpaceMesh"

const SUB = ["S", "U", "B"]
const SPATIAL = ["S", "P", "A", "T", "I", "A", "L"]

/** Milliseconds without pointer movement before the well starts drifting by itself. */
const IDLE_AFTER = 2400

const signed = (value: number) => `${value < 0 ? "−" : "+"}${Math.abs(value).toFixed(2)}`

/**
 * Layer 00, the surface.
 *
 * On load the wordmark sits on a section line drawn across a plan view of
 * "space" (the mesh). Scrolling is the descent: the plane tilts until it is seen
 * edge-on and becomes that line, and SUB drops beneath it. The name, acted out.
 */
export default function Hero() {
  const root = useAnimeScope<HTMLElement>((scope, hero) => {
    const { reduce, short } = scope.matches
    const find = <T extends Element>(selector: string) => hero.querySelector<T>(selector)!

    const stage = find<HTMLElement>(".sss-hero__stage")
    const ruleLine = find<HTMLElement>(".sss-rule__line")
    const sub = find<HTMLElement>(".sss-word__sub")
    const copy = find<HTMLElement>(".sss-hero__copy")
    const coords = [...hero.querySelectorAll<HTMLElement>(".sss-coord__v")]

    const mesh = new SpaceMesh(find<HTMLCanvasElement>(".sss-hero__mesh"))
    const state = mesh.state

    let stageWidth = 0
    let ruleY = 0
    let lastPointer = -Infinity
    let disposed = false

    // ── Layout ──────────────────────────────────────────────────────────────
    // The mesh is centred on the section line, wherever the layout puts it.
    const measure = () => {
      const stageBox = stage.getBoundingClientRect()
      const ruleBox = ruleLine.getBoundingClientRect()
      stageWidth = stageBox.width
      ruleY = ruleBox.top - stageBox.top + ruleBox.height / 2
      mesh.resize(stageBox.width, stageBox.height, ruleY)
      stage.style.setProperty("--rule-y", `${ruleY}px`)
      if (lastPointer === -Infinity) {
        state.wellX = stageWidth * 0.5
        state.wellY = ruleY
      }
      if (reduce) mesh.render(0)
    }
    measure()
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(stage)

    // ── Ripples ─────────────────────────────────────────────────────────────
    const pluck = (x: number, y: number, amp = 1) => {
      if (reduce) return
      const ripple = mesh.spawnRipple(x, y, amp)
      animate(ripple, {
        radius: mesh.reach,
        amp: { to: 0, ease: "inSine" },
        duration: 2400,
        ease: "outQuad",
        onComplete: () => mesh.dropRipple(ripple),
      })
    }

    // ── Intro ───────────────────────────────────────────────────────────────
    const intro = createTimeline({ autoplay: false, defaults: { ease: "outExpo" } })
      .add(state, { reveal: [0, 1], duration: 1900, ease: "outQuart" }, 0)
      .call(() => pluck(stageWidth * 0.5, ruleY, 0.8), 150)
      .add(".sss-ch", { y: ["125%", "0%"], duration: 1200, delay: stagger(45) }, 200)
      .add(".sss-rule__line", { scaleX: [0, 1], duration: 1300, ease: "inOutQuart" }, 520)
      .add(".sss-rule__mark", { opacity: [0, 1], scale: [0.3, 1], duration: 600, delay: stagger(900) }, 560)
      .add(".sss-lockup__tag", { opacity: [0, 1], x: [18, 0], duration: 900 }, 1050)
      .add(".sss-annot", { opacity: [0, 1], y: [-10, 0], duration: 800, delay: stagger(110) }, 950)
      .add(".sss-hero__lede", { opacity: [0, 1], y: [22, 0], duration: 1000 }, 1150)
      .add(".sss-hero__actions > *", { opacity: [0, 1], y: [16, 0], duration: 800, delay: stagger(90) }, 1350)
      .add(".sss-cue__inner", { opacity: [0, 1], duration: 900 }, 1750)

    if (reduce) {
      state.reveal = 1
      intro.complete()
      mesh.render(0)
    } else {
      // Hold the wordmark until its typeface is in, but never for long.
      const start = () => {
        if (!disposed && intro.currentTime === 0) intro.play()
      }
      document.fonts.load('1em "Asimovian"').then(start, start)
      window.setTimeout(start, 1200)
    }

    // ── The well: follows the pointer, drifts when nobody is steering ───────
    const well = createAnimatable(state, { wellX: 620, wellY: 620, wellDepth: 900, ease: "out(4)" })

    const toStage = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect()
      return [event.clientX - box.left, event.clientY - box.top] as const
    }
    const onPointerMove = (event: PointerEvent) => {
      // A finger on the page is scrolling, not steering.
      if (event.pointerType === "touch") return
      const [x, y] = toStage(event)
      lastPointer = performance.now()
      well.wellX(x)
      well.wellY(y)
      well.wellDepth(1)
    }
    const onPointerDown = (event: PointerEvent) => {
      const [x, y] = toStage(event)
      pluck(x, y)
    }
    if (!reduce) {
      stage.addEventListener("pointermove", onPointerMove)
      stage.addEventListener("pointerdown", onPointerDown)
    }

    // ── Frame loop ──────────────────────────────────────────────────────────
    let frame = 0
    const loop = createTimer({
      autoplay: !reduce,
      onUpdate: (timer) => {
        const time = timer.currentTime / 1000

        if (performance.now() - lastPointer > IDLE_AFTER) {
          well.wellX(stageWidth * (0.5 + 0.3 * Math.sin(time * 0.33)))
          well.wellY(ruleY + mesh.halfHeight * 0.46 * Math.sin(time * 0.49 + 1.3))
          well.wellDepth(0.6)
        }

        mesh.render(time)

        // The readout only needs to look live, not update every frame.
        if (frame++ % 4 === 0 && coords.length === 3) {
          coords[0].textContent = signed((state.wellX / stageWidth) * 2 - 1)
          coords[1].textContent = signed(-(state.wellY - ruleY) / Math.max(1, mesh.halfHeight))
          coords[2].textContent = signed(-state.wellDepth * 0.5)
        }
      },
    })

    // Nothing to draw once the hero has scrolled away.
    const visibility = new IntersectionObserver(([entry]) => {
      if (reduce) return
      if (entry.isIntersecting) loop.resume()
      else loop.pause()
    })
    visibility.observe(stage)

    // ── The descent: scroll tilts the plane and takes SUB under ─────────────
    if (!reduce && !short) {
      createTimeline({
        defaults: { ease: "linear" },
        autoplay: onScroll({ target: hero, enter: "top top", leave: "bottom bottom", sync: 0.55 }),
        onUpdate: (timeline) => copy.toggleAttribute("inert", timeline.progress > 0.2),
      })
        .add(state, { tilt: 0, swell: 0.55, duration: 640, ease: "inOutSine" }, 0)
        .add(".sss-cue", { opacity: 0, duration: 120 }, 0)
        .add(".sss-hero__copy", { opacity: 0, y: 36, duration: 300, ease: "inQuad" }, 30)
        .add(".sss-swap__a", { opacity: 0, y: -6, duration: 110 }, 430)
        .add(".sss-swap__b", { opacity: [0, 1], y: [6, 0], duration: 110 }, 540)
        .add(".sss-hero__glow", { opacity: [0, 1], duration: 400 }, 500)
        .add(".sss-sink", { "--sink": [0, 1], duration: 300, delay: stagger(48), ease: "outBack(1.5)" }, 600)
        .add(".sss-word__sub", { "--glow": [0, 1], duration: 300 }, 690)
        .call(() => {
          // SUB breaks the surface: send a wave down the section line.
          const box = sub.getBoundingClientRect()
          pluck(box.left + box.width / 2 - stage.getBoundingClientRect().left, ruleY, 0.9)
        }, 650)
    }

    // The scroll cue is a slow, looping drip.
    if (!reduce) {
      animate(".sss-cue__drop", {
        y: ["-100%", "260%"],
        duration: 1900,
        ease: "inOutQuad",
        loop: true,
        loopDelay: 500,
      })
    }

    return () => {
      disposed = true
      resizeObserver.disconnect()
      visibility.disconnect()
      stage.removeEventListener("pointermove", onPointerMove)
      stage.removeEventListener("pointerdown", onPointerDown)
      copy.removeAttribute("inert")
    }
  })

  return (
    <section ref={root} id="surface" className="sss-hero" aria-labelledby="sss-wordmark" data-intro-root>
      <div className="sss-hero__stage">
        <canvas className="sss-hero__mesh" aria-hidden="true" />
        <div className="sss-hero__glow" aria-hidden="true" />

        <div className="sss-hero__top" aria-hidden="true">
          <p className="sss-annot" data-intro="fade">
            <span className="sss-annot__key">Fig. 0</span>
            <span className="sss-swap">
              <span className="sss-swap__a">Plan view</span>
              <span className="sss-swap__b">Section A–A′</span>
            </span>
          </p>
          <p className="sss-annot sss-coord" data-intro="fade">
            <span>
              X <b className="sss-coord__v">+0.00</b>
            </span>
            <span>
              Y <b className="sss-coord__v">+0.00</b>
            </span>
            <span>
              Z <b className="sss-coord__v">−0.00</b>
            </span>
          </p>
        </div>

        <div className="sss-lockup">
          <p className="sss-lockup__tag" data-intro="fade" aria-hidden="true">
            Studio
          </p>
          <h1 id="sss-wordmark" className="sss-word">
            <span className="sss-sr">Sub Spatial Studio</span>
            <span className="sss-word__line" aria-hidden="true">
              <span className="sss-word__sub">
                {SUB.map((char, index) => (
                  <span className="sss-sink" key={index}>
                    <span className="sss-mask">
                      <span className="sss-ch">{char}</span>
                    </span>
                  </span>
                ))}
              </span>
              <span className="sss-word__spatial">
                {SPATIAL.map((char, index) => (
                  <span className="sss-mask" key={index}>
                    <span className="sss-ch">{char}</span>
                  </span>
                ))}
              </span>
            </span>
          </h1>
          <div className="sss-rule" aria-hidden="true">
            <span className="sss-rule__line" data-intro="draw" />
            <span className="sss-rule__mark sss-rule__mark--a" data-intro="fade">
              A
            </span>
            <span className="sss-rule__mark sss-rule__mark--b" data-intro="fade">
              A′
            </span>
          </div>
          <div className="sss-lockup__under" aria-hidden="true" />
        </div>

        <div className="sss-hero__bottom">
          <div className="sss-hero__copy">
            <p className="sss-hero__lede" data-intro="fade">
              An independent studio making apps for Apple Vision Pro and iPhone.{" "}
              <strong>Software built to live in your world, not just on a screen.</strong>
            </p>
            <div className="sss-hero__actions">
              <a
                className="sss-btn sss-btn--solid"
                href="#work"
                data-intro="fade"
                onClick={(event) => {
                  event.preventDefault()
                  scrollToSection("work")
                }}
              >
                See the work
                <ArrowDown />
              </a>
              <TransitionLink className="sss-btn sss-btn--ghost" href="/about" data-intro="fade">
                About the studio
              </TransitionLink>
            </div>
          </div>

          <div className="sss-cue" aria-hidden="true">
            <div className="sss-cue__inner" data-intro="fade">
              <span>Scroll to go under</span>
              <span className="sss-cue__track">
                <span className="sss-cue__drop" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
