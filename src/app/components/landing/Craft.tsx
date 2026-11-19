"use client"

import { useState } from "react"
import { animate, createTimeline, onScroll, stagger, svg } from "animejs"
import LayerLabel from "@/app/components/studio/LayerLabel"
import { armReveals } from "@/app/components/studio/reveal"
import { useAnimeScope } from "@/app/components/studio/useAnimeScope"

const LAYERS = [
  {
    name: "Interaction",
    body: "Comfortable, readable interfaces with tactile feedback, designed for natural gestures.",
    tools: ["SwiftUI"],
  },
  {
    name: "Form",
    body: "3D-first design: cinematic lighting, vibrant materials and purposeful motion.",
    tools: ["Blender", "RealityKit"],
  },
  {
    name: "Foundation",
    body: "Production-quality engineering applied to every release: clean architecture, thorough testing, reliable performance.",
    tools: ["Swift", "Unity PolySpatial"],
  },
]

// ── Drawing the stack ───────────────────────────────────────────────────────
// Each plate is a diamond with half-width HW and half-height HH. `pt` places a
// point on a plate from plate coordinates (u, v in -1..1) and a height z.
const CX = 260
const HW = 200
const HH = 84
/** Vertical centres of the three plates when fully exploded. */
const REST = [112, 272, 432]
/** How far the outer plates travel in from their exploded position. */
const TRAVEL = 132

const pt = (u: number, v: number, z = 0) =>
  `${(CX + ((u - v) * HW) / 2).toFixed(1)} ${(((u + v) * HH) / 2 - z).toFixed(1)}`
const poly = (...points: string[]) => `M${points.join("L")}Z`

const PLATE = poly(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1))

/** An upright panel standing on the plate, like a window floating in a room. */
const panel = (u0: number, u1: number, v: number, height: number, lift = 6) =>
  poly(pt(u0, v, lift), pt(u1, v, lift), pt(u1, v, lift + height), pt(u0, v, lift + height))

/** A box sitting on the plate: its three visible faces. */
function box(u0: number, u1: number, v0: number, v1: number, h: number) {
  return [
    poly(pt(u0, v0, h), pt(u1, v0, h), pt(u1, v1, h), pt(u0, v1, h)),
    poly(pt(u0, v1, h), pt(u1, v1, h), pt(u1, v1), pt(u0, v1)),
    poly(pt(u1, v0, h), pt(u1, v1, h), pt(u1, v1), pt(u1, v0)),
  ]
}

const GRID = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]
  .flatMap((k) => [`M${pt(k, -1)}L${pt(k, 1)}`, `M${pt(-1, k)}L${pt(1, k)}`])
  .join("")
/** A trace running along the grid on the bottom plate. */
const TRACE = `M${pt(-0.75, 0.5)}L${pt(-0.25, 0.5)}L${pt(-0.25, -0.25)}L${pt(0.5, -0.25)}L${pt(0.5, -0.75)}`
const TRACE_STOPS = [pt(-0.75, 0.5), pt(-0.25, -0.25), pt(0.5, -0.75)].map((p) => p.split(" ").map(Number))

/** Fig. 4: the three plates. `active` is the index of the plate to light up. */
function StackDiagram({ active }: { active: number }) {
  return (
    <svg
      className="sss-stack"
      viewBox="0 0 520 540"
      role="img"
      aria-label="An exploded diagram of an app as three stacked plates: interaction on top, form in the middle, foundation underneath"
    >
      <g aria-hidden="true">
        {[CX - HW, CX, CX + HW].map((x) => (
          <line className="sss-stack__guide" x1={x} x2={x} y1={REST[0]} y2={REST[2]} key={x} />
        ))}

        {/* Drawn bottom plate first so the upper ones sit in front. */}
        <g transform={`translate(0 ${REST[2]})`}>
          <g className="sss-plate sss-plate--2" data-active={active === 2 ? "" : undefined}>
            <path className="sss-plate__face" d={PLATE} />
            <path className="sss-plate__detail sss-plate__detail--faint" d={GRID} />
            <path className="sss-plate__detail sss-plate__trace" d={TRACE} />
            {TRACE_STOPS.map(([x, y]) => (
              <circle className="sss-plate__stop" cx={x} cy={y} r="3.4" key={`${x}-${y}`} />
            ))}
            <circle className="sss-plate__pulse" r="3" />
            <text className="sss-plate__tag" x={CX + HW + 14} y="4">
              03
            </text>
          </g>
        </g>

        <g transform={`translate(0 ${REST[1]})`}>
          <g className="sss-plate sss-plate--1" data-active={active === 1 ? "" : undefined}>
            <path className="sss-plate__face" d={PLATE} />
            {box(-0.38, 0.22, -0.3, 0.3, 46).map((d) => (
              <path className="sss-plate__detail sss-plate__solid" d={d} key={d} />
            ))}
            <g className="sss-plate__orb">
              <circle className="sss-plate__detail sss-plate__solid" cx={CX + 96} cy="-22" r="19" />
              <ellipse className="sss-plate__detail" cx={CX + 96} cy="-22" rx="19" ry="6.5" />
            </g>
            <text className="sss-plate__tag" x={CX + HW + 14} y="4">
              02
            </text>
          </g>
        </g>

        <g transform={`translate(0 ${REST[0]})`}>
          <g className="sss-plate sss-plate--0" data-active={active === 0 ? "" : undefined}>
            <path className="sss-plate__face" d={PLATE} />
            <path className="sss-plate__detail sss-plate__solid" d={panel(-0.66, 0.02, -0.1, 50)} />
            <path className="sss-plate__detail" d={`M${pt(-0.56, -0.1, 44)}L${pt(-0.2, -0.1, 44)}`} />
            <path className="sss-plate__detail sss-plate__solid" d={panel(0.12, 0.58, 0.34, 34)} />
            <g transform={`translate(${pt(0.42, -0.5)})`}>
              <ellipse className="sss-plate__detail" rx="9" ry="3.8" />
              <ellipse className="sss-plate__detail sss-plate__tap" rx="9" ry="3.8" />
            </g>
            <text className="sss-plate__tag" x={CX + HW + 14} y="4">
              01
            </text>
          </g>
        </g>
      </g>
    </svg>
  )
}

/** Layer 03. How an app here is put together, drawn as an exploded stack. */
export default function Craft() {
  const [active, setActive] = useState(0)

  const root = useAnimeScope<HTMLElement>((scope, section) => {
    const { reduce } = scope.matches
    armReveals(section, reduce)
    if (reduce) return

    const stack = section.querySelector<SVGElement>(".sss-stack")!

    // Scrolling pulls the stack apart. The guides between the plates stretch with it.
    createTimeline({
      defaults: { ease: "inOutSine" },
      autoplay: onScroll({ target: stack, enter: "bottom top", leave: "center+=8% center", sync: 0.5 }),
    })
      .add(".sss-plate--0", { y: [TRAVEL, 0], duration: 1000 }, 0)
      .add(".sss-plate--2", { y: [-TRAVEL, 0], duration: 1000 }, 0)
      .add(".sss-stack__guide", { y1: [REST[0] + TRAVEL, REST[0]], y2: [REST[2] - TRAVEL, REST[2]], duration: 1000 }, 0)
      .add(".sss-plate__tag", { opacity: [0, 1], duration: 300, delay: stagger(60) }, 620)

    // Small signs of life on each plate.
    animate(".sss-plate__tap", { scale: [0.5, 2.1], opacity: [0.9, 0], duration: 2200, ease: "outQuad", loop: true })
    animate(".sss-plate__orb", { y: [-5, 5], duration: 2600, ease: "inOutSine", loop: true, alternate: true })
    // A pulse runs along the trace on the bottom plate. It stays hidden (see
    // landing.css) unless this runs, since without motion it has nowhere to be.
    const { translateX, translateY } = svg.createMotionPath(".sss-plate__trace")
    animate(".sss-plate__pulse", {
      translateX,
      translateY,
      opacity: [
        { to: 1, duration: 300 },
        { to: 1, duration: 3200 },
        { to: 0, duration: 300 },
      ],
      duration: 3800,
      ease: "inOutQuad",
      loop: true,
      loopDelay: 500,
    })
  })

  return (
    <section ref={root} id="craft" className="sss-sec sss-craft" aria-labelledby="sss-craft-title">
      <div className="sss-wrap">
        <header className="sss-head" data-reveal-group>
          <LayerLabel z="3.00" layer={3} name="Craft" />
          <h2 id="sss-craft-title" className="sss-title" data-lines>
            Built in layers
          </h2>
          <p className="sss-lede" data-reveal>
            Every app here is three layers deep. You only ever touch the top one.
          </p>
        </header>

        <div className="sss-craft__grid">
          <figure className="sss-craft__fig" data-reveal-group>
            {/* The reveal sits on a wrapper: on an <svg> root, anime.js would treat `y` as the attribute. */}
            <div data-reveal>
              <StackDiagram active={active} />
            </div>
            <figcaption className="sss-cap" data-reveal>
              <b>Fig. 4</b>
              <span>An app, exploded.</span>
            </figcaption>
          </figure>

          <ol className="sss-layers" data-reveal-group>
            {LAYERS.map((layer, index) => (
              <li className="sss-layer" data-active={active === index ? "" : undefined} data-reveal key={layer.name}>
                <button
                  type="button"
                  className="sss-layer__btn"
                  aria-pressed={active === index}
                  onClick={() => setActive(index)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setActive(index)
                  }}
                  onFocus={() => setActive(index)}
                >
                  <span className="sss-layer__n" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="sss-layer__main">
                    <span className="sss-layer__name">{layer.name}</span>
                    <span className="sss-layer__body">{layer.body}</span>
                    <span className="sss-layer__tools">
                      {layer.tools.map((tool) => (
                        <span key={tool}>{tool}</span>
                      ))}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
