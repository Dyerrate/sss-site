"use client"

import { animate, createAnimatable, createTimeline, onScroll, stagger, svg, utils } from "animejs"
import LayerLabel from "@/app/components/studio/LayerLabel"
import { MARK_CONTOURS, MARK_PATH, MARK_VIEWBOX } from "./markPaths"
import { armReveals } from "@/app/components/studio/reveal"
import { useAnimeScope } from "@/app/components/studio/useAnimeScope"

/** The headword, syllable by syllable. The dots between them are set in ember. */
const SYLLABLES = ["sub", "spa", "tial"]

const SENSES = [
  {
    sense: "Beneath the surface of space.",
    gloss: "The layer where flat things gain depth.",
  },
  {
    sense: "Of software: made to exist in your world, not just on it.",
    gloss: "“A subspatial take on poker night.”",
  },
  {
    sense: "Of a studio: independent, and one engineer deep.",
    gloss: "Design, code and 3D, all from the same desk.",
  },
]

/** Layer 01. The name, defined, next to the mark drawing itself in. */
export default function Definition() {
  const root = useAnimeScope<HTMLElement>((scope, section) => {
    const { reduce, fine } = scope.matches
    armReveals(section, reduce)

    const word = section.querySelector<HTMLElement>(".sss-def__word")!
    const figure = section.querySelector<HTMLElement>(".sss-mark")!
    const tilt = section.querySelector<HTMLElement>(".sss-mark__tilt")!

    if (reduce) {
      utils.set(".sss-ch", { y: "0%" })
      utils.set(".sss-mark__fill, .sss-mark__glow", { opacity: 1 })
      return
    }

    // The headword surfaces letter by letter.
    animate(".sss-ch", {
      y: ["125%", "0%"],
      duration: 1200,
      delay: stagger(42),
      ease: "outExpo",
      autoplay: onScroll({ target: word, enter: "bottom-=14% top", repeat: false }),
    })

    // The mark is tied to the scrollbar: each contour draws, then the fill floods in.
    createTimeline({
      defaults: { ease: "linear" },
      autoplay: onScroll({ target: figure, enter: "bottom-=6% top", leave: "center center", sync: 0.5 }),
    })
      .add(svg.createDrawable(".sss-mark__line"), { draw: ["0 0", "0 1"], duration: 700, delay: stagger(45), ease: "inOutSine" }, 0)
      .add(".sss-mark__glow", { opacity: [0, 1], scale: [0.6, 1], duration: 420 }, 560)
      .add(".sss-mark__fill", { opacity: [0, 1], duration: 300 }, 690)

    // With a mouse, the mark leans towards the pointer. Its outline sits a
    // little in front of its fill, so the two part slightly as it turns.
    if (!fine) return
    const lean = createAnimatable(tilt, { rotateX: 800, rotateY: 800, ease: "out(3)" })
    const onMove = (event: PointerEvent) => {
      const box = figure.getBoundingClientRect()
      const x = (event.clientX - (box.left + box.width / 2)) / box.width
      const y = (event.clientY - (box.top + box.height / 2)) / box.height
      lean.rotateY(utils.clamp(x, -1.2, 1.2) * 16)
      lean.rotateX(utils.clamp(y, -1.2, 1.2) * -12)
    }
    const onLeave = () => {
      lean.rotateX(0)
      lean.rotateY(0)
    }
    section.addEventListener("pointermove", onMove)
    section.addEventListener("pointerleave", onLeave)
    return () => {
      section.removeEventListener("pointermove", onMove)
      section.removeEventListener("pointerleave", onLeave)
    }
  })

  return (
    <section ref={root} id="definition" className="sss-sec sss-def" aria-labelledby="sss-def-word">
      <div className="sss-wrap">
        <header className="sss-def__head" data-reveal-group>
          <LayerLabel z="1.00" layer={1} name="Definition" />
          <h2 id="sss-def-word" className="sss-def__word">
            <span className="sss-sr">subspatial</span>
            <span aria-hidden="true">
              {SYLLABLES.map((syllable, s) => (
                <span key={syllable}>
                  {s > 0 && (
                    <span className="sss-mask sss-def__dot">
                      <span className="sss-ch">·</span>
                    </span>
                  )}
                  {[...syllable].map((char, c) => (
                    <span className="sss-mask" key={c}>
                      <span className="sss-ch">{char}</span>
                    </span>
                  ))}
                </span>
              ))}
            </span>
          </h2>
          <p className="sss-def__pron" data-reveal>
            <span>/ sub-SPAY-shul /</span>
            <em>adjective</em>
          </p>
        </header>

        <div className="sss-def__grid">
          <ol className="sss-def__list" data-reveal-group>
            {SENSES.map(({ sense, gloss }) => (
              <li key={sense} data-reveal>
                <div>
                  <p className="sss-def__sense">{sense}</p>
                  <p className="sss-def__gloss">{gloss}</p>
                </div>
              </li>
            ))}
          </ol>

          <figure className="sss-def__fig" data-reveal-group>
            <div
              className="sss-mark"
              role="img"
              aria-label="The Sub Spatial Studio mark: a cube with the letter S running through it"
            >
              <div className="sss-mark__glow" />
              <div className="sss-mark__tilt">
                <svg className="sss-mark__layer" viewBox={MARK_VIEWBOX} aria-hidden="true">
                  <path className="sss-mark__fill" d={MARK_PATH} />
                </svg>
                <svg className="sss-mark__layer sss-mark__layer--front" viewBox={MARK_VIEWBOX} aria-hidden="true">
                  {MARK_CONTOURS.map((d, index) => (
                    <path className="sss-mark__line" d={d} key={index} />
                  ))}
                </svg>
              </div>
            </div>
            <figcaption className="sss-cap" data-reveal>
              <b>Fig. 1</b>
              <span>The mark. A cube of space, and the S running through it.</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
