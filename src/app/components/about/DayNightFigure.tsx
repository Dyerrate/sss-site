"use client"

import { animate, createTimeline, onScroll, stagger, svg, utils } from "animejs"
import { useAnimeScope } from "@/app/components/studio/useAnimeScope"

// The figure is a day drawn as a circle, cut in half by the surface line.
const CX = 260
const CY = 220
const R = 150

/** Left horizon, over the top, to the right horizon: the day. */
const DAY = `M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}`
/** Right horizon, underneath, back to the left: the night. */
const NIGHT = `M${CX + R} ${CY}A${R} ${R} 0 0 1 ${CX - R} ${CY}`

/** Hour marks around the dial. The lower twelve fall below the line. */
const HOURS = Array.from({ length: 24 }, (_, hour) => {
  const angle = Math.PI + (hour / 24) * Math.PI * 2
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return {
    below: sin > 0.001,
    d: `M${(CX + cos * (R + 10)).toFixed(1)} ${(CY + sin * (R + 10)).toFixed(1)}L${(CX + cos * (R + 18)).toFixed(1)} ${(CY + sin * (R + 18)).toFixed(1)}`,
  }
})

/** How long one full day takes to go round, in milliseconds. */
const DAY_LENGTH = 16000

/**
 * Fig. 1 on the About page. "Engineer by day, creator by night", drawn with
 * the site's own surface line: the day job runs above it, the studio beneath.
 * One body travels the whole circle. It is bone-white while it is above the
 * line and ember once it goes under.
 */
export default function DayNightFigure() {
  const root = useAnimeScope<HTMLDivElement>((scope, figure) => {
    const { reduce } = scope.matches
    const orbit = figure.querySelector<SVGPathElement>(".sss-day__orbit")!
    const bodies = figure.querySelectorAll<SVGCircleElement>(".sss-day__body")

    if (reduce) {
      // Mid-evening: just under the line, on the studio's side of it.
      const point = orbit.getPointAtLength(orbit.getTotalLength() * 0.58)
      utils.set(bodies, { translateX: point.x, translateY: point.y })
      return
    }

    utils.set(bodies, { opacity: 0 })
    createTimeline({ autoplay: onScroll({ target: figure, enter: "bottom-=20% top", repeat: false }) })
      .add(".sss-day__line", { scaleX: [0, 1], duration: 1200, ease: "inOutQuart" }, 0)
      .add(svg.createDrawable(".sss-day__arc"), { draw: ["0 0", "0 1"], duration: 1500, delay: stagger(450), ease: "inOutQuart" }, 250)
      .add(".sss-day__hour", { opacity: [0, 1], duration: 500, delay: stagger(28) }, 500)
      .add(".sss-day__under", { opacity: [0, 1], duration: 1200, ease: "outQuad" }, 900)
      .add(".sss-day__label", { opacity: [0, 1], y: [10, 0], duration: 900, delay: stagger(160), ease: "outExpo" }, 1000)
      .add(bodies, { opacity: 1, duration: 600 }, 1300)

    // Round and round, for as long as the figure is on screen.
    const { translateX, translateY } = svg.createMotionPath(orbit)
    animate(bodies, {
      translateX,
      translateY,
      duration: DAY_LENGTH,
      ease: "linear",
      loop: true,
      autoplay: onScroll({ target: figure, sync: "resume pause" }),
    })
  })

  return (
    <div ref={root} className="sss-day">
      <svg
        viewBox="0 0 520 440"
        role="img"
        aria-label="A day drawn as a circle crossed by a horizontal line. Above the line it is labelled day, engineer. Below the line it is labelled night, creator."
      >
        <defs>
          <clipPath id="sss-day-above">
            <rect x="0" y="0" width="520" height={CY} />
          </clipPath>
          <clipPath id="sss-day-below">
            <rect x="0" y={CY} width="520" height={440 - CY} />
          </clipPath>
          <radialGradient id="sss-day-glow" cx="0.5" cy="0" r="1">
            <stop offset="0" stopColor="#fe5430" stopOpacity="0.3" />
            <stop offset="1" stopColor="#fe5430" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g aria-hidden="true">
          {/* The half of the day that happens beneath the surface. */}
          <path className="sss-day__under" d={`M${CX - R} ${CY}A${R} ${R} 0 0 0 ${CX + R} ${CY}Z`} fill="url(#sss-day-glow)" />

          {HOURS.map(({ d, below }) => (
            <path className={below ? "sss-day__hour sss-day__hour--night" : "sss-day__hour"} d={d} key={d} />
          ))}

          <path className="sss-day__arc" d={DAY} />
          <path className="sss-day__arc sss-day__arc--night" d={NIGHT} />
          <path className="sss-day__orbit" d={`${DAY}A${R} ${R} 0 0 1 ${CX - R} ${CY}`} />

          <line className="sss-day__line" x1="14" x2="506" y1={CY} y2={CY} />

          <g className="sss-day__label">
            <text className="sss-day__when" x={CX} y={CY - 78}>
              Day
            </text>
            <text className="sss-day__who" x={CX} y={CY - 40}>
              Engineer
            </text>
          </g>
          <g className="sss-day__label">
            <text className="sss-day__when sss-day__when--night" x={CX} y={CY + 58}>
              Night
            </text>
            <text className="sss-day__who sss-day__who--night" x={CX} y={CY + 96}>
              Creator
            </text>
          </g>

          {/* One body, drawn twice: each copy only shows on its own side of the line. */}
          <g clipPath="url(#sss-day-above)">
            <circle className="sss-day__body" r="10" />
          </g>
          <g clipPath="url(#sss-day-below)">
            <circle className="sss-day__body sss-day__body--night" r="10" />
          </g>
        </g>
      </svg>
    </div>
  )
}
