"use client"

import { createAnimatable, createTimeline, stagger } from "animejs"
import TransitionLink from "@/app/components/TransitionLink"
import { ArrowUp } from "./icons"
import { useAnimeScope } from "./useAnimeScope"

type Props = {
  /** id for in-page links and the depth gauge. */
  id?: string
  /** The layer this page sits in. Shown in the annotation and as the large numeral. */
  layer: number
  title: string
  lede: string
}

/** One glyph in a clip, so it can slide up into view. */
function Glyphs({ text }: { text: string }) {
  return [...text].map((char, index) => (
    <span className="sss-mask" key={index}>
      <span className="sss-ch">{char === " " ? " " : char}</span>
    </span>
  ))
}

/**
 * The opening of a page that sits beneath the surface (Products, About).
 *
 * Where the landing page ends its hero looking at the section line from the
 * side, these pages start under it: the line runs across the top, the glow
 * falls away below, and the page's layer number hangs there in the same ember
 * outline SUB takes on when it goes under.
 */
export default function PageHead({ id = "top", layer, title, lede }: Props) {
  const number = String(layer).padStart(2, "0")

  const root = useAnimeScope<HTMLElement>((scope, head) => {
    const { reduce, fine } = scope.matches
    let disposed = false

    const intro = createTimeline({ autoplay: false, defaults: { ease: "outExpo" } })
      .add(".sss-phead__line", { scaleX: [0, 1], duration: 1400, ease: "inOutQuart" }, 0)
      .add(".sss-phead__glow", { opacity: [0, 1], duration: 1800, ease: "outQuad" }, 250)
      .add(".sss-phead__num .sss-ch", { y: ["125%", "0%"], duration: 1400, delay: stagger(110) }, 200)
      .add(".sss-phead__title .sss-ch", { y: ["125%", "0%"], duration: 1200, delay: stagger(42) }, 320)
      .add('[data-intro="rise"]', { opacity: [0, 1], y: [18, 0], duration: 900, delay: stagger(120) }, 700)

    if (reduce) {
      intro.complete()
      return
    }

    // Hold the headline until its typeface is in, but never for long.
    const start = () => {
      if (!disposed && intro.currentTime === 0) intro.play()
    }
    document.fonts.load('1em "Asimovian"').then(start, start)
    window.setTimeout(start, 1200)

    // With a mouse, the numeral drifts a little against the pointer: it is further away.
    if (!fine) return () => void (disposed = true)
    const numeral = head.querySelector<HTMLElement>(".sss-phead__num")!
    const drift = createAnimatable(numeral, { x: 900, y: 900, ease: "out(3)" })
    const onMove = (event: PointerEvent) => {
      const box = head.getBoundingClientRect()
      drift.x(((event.clientX - box.left) / box.width - 0.5) * -26)
      drift.y(((event.clientY - box.top) / box.height - 0.5) * -16)
    }
    head.addEventListener("pointermove", onMove)
    return () => {
      disposed = true
      head.removeEventListener("pointermove", onMove)
    }
  })

  return (
    <header ref={root} id={id} className="sss-phead" data-intro-root>
      <span className="sss-phead__line" data-intro="draw" aria-hidden="true" />
      <span className="sss-phead__glow" data-intro="fade" aria-hidden="true" />

      <div className="sss-wrap">
        <p className="sss-phead__crumb" data-intro="rise">
          <TransitionLink href="/">
            <ArrowUp />
            Surface
          </TransitionLink>
          <span className="sss-phead__z">Z −{layer}.00</span>
          <span>Layer {number}</span>
        </p>

        <div className="sss-phead__row">
          <h1 className="sss-phead__title">
            <span className="sss-sr">{title}</span>
            <span aria-hidden="true">
              <Glyphs text={title} />
            </span>
          </h1>
          <span className="sss-phead__num" aria-hidden="true">
            <Glyphs text={number} />
          </span>
        </div>

        <p className="sss-lede sss-phead__lede" data-intro="rise">
          {lede}
        </p>
      </div>
    </header>
  )
}
