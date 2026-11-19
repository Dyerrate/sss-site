"use client"

import { useEffect, useRef, useState } from "react"
import { createAnimatable } from "animejs"
import { scrollToSection } from "./reveal"

export type GaugeLayer = {
  /** id of the section element this tick points at. */
  id: string
  name: string
}

type Props = {
  /** The page's sections, top to bottom. */
  layers: GaugeLayer[]
  /**
   * Leave unset on the landing page, where each section is a whole layer and
   * the readout runs 0, 1, 2 and so on. Set it on a page that sits inside one
   * layer (Products is 2, About is 3): the readout then runs from `base` to
   * just under `base + 1`, and the gauge is visible from the top of the page.
   */
  base?: number
}

/** Vertical distance between two ticks on the rail, in pixels. Matches studio.css. */
const TICK_GAP = 44

/**
 * The depth sounder. Scroll position, read as depth below the surface. It
 * doubles as in-page navigation.
 */
export default function DepthGauge({ layers, base }: Props) {
  const gauge = useRef<HTMLElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const line = useRef<HTMLSpanElement>(null)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const count = layers.length
    const sections = layers.map(({ id }) => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    if (sections.length !== count || !dot.current) return

    const marker = createAnimatable(dot.current, { y: 420, ease: "out(3)" })
    let tops: number[] = []
    let end = 0
    let queued = 0

    const measure = () => {
      tops = sections.map((section) => section.getBoundingClientRect().top + window.scrollY)
      end = tops[count - 1] + sections[count - 1].offsetHeight
    }

    const update = () => {
      queued = 0
      // Position is read a third of the way down the viewport: the index of the
      // section under that line, plus how far through it the line has travelled.
      const probe = window.scrollY + window.innerHeight * 0.35
      let position = 0
      for (let i = 0; i < count; i++) {
        const next = i + 1 < count ? tops[i + 1] : end
        if (probe >= next) continue
        position = i + Math.max(0, Math.min(0.999, (probe - tops[i]) / (next - tops[i])))
        break
      }
      if (probe >= end) position = count - 0.001

      const depth = base === undefined ? position : base + position / count
      setCurrent(Math.min(count - 1, Math.floor(position)))
      if (readout.current) readout.current.textContent = `Z −${depth.toFixed(2)}`
      marker.y(position * TICK_GAP)

      // The small-screen hairline fills with plain scroll progress, so it starts empty.
      const travel = Math.max(1, end - window.innerHeight - tops[0])
      const progress = Math.max(0, Math.min(1, (window.scrollY - tops[0]) / travel))
      if (line.current) line.current.style.transform = `scaleY(${progress})`

      // On the landing page the gauge waits until the visitor has gone under the
      // surface. Everywhere it steps aside once the page content has scrolled away.
      const under = base !== undefined || window.scrollY > tops[1] - window.innerHeight * 0.9
      const past = window.scrollY + window.innerHeight * 0.5 > end
      gauge.current?.toggleAttribute("data-on", under && !past)
    }

    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(update)
    }
    const onResize = () => {
      measure()
      onScroll()
    }

    measure()
    update()
    const observer = new ResizeObserver(onResize)
    sections.forEach((section) => observer.observe(section))
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
      cancelAnimationFrame(queued)
      marker.revert()
    }
  }, [layers, base])

  return (
    <>
      <nav ref={gauge} className="sss-gauge" aria-label="Page sections">
        <span ref={readout} className="sss-gauge__z" aria-hidden="true">
          Z −{(base ?? 0).toFixed(2)}
        </span>
        <div className="sss-gauge__rail" style={{ height: layers.length * TICK_GAP }}>
          <span ref={dot} className="sss-gauge__dot" aria-hidden="true" />
          <ol className="sss-gauge__list">
            {layers.map(({ id, name }, index) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={current === index ? "true" : undefined}
                  onClick={(event) => {
                    event.preventDefault()
                    scrollToSection(id)
                  }}
                >
                  <span className="sss-gauge__tick" aria-hidden="true" />
                  <span className="sss-gauge__name">{name}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      {/* On small screens the gauge shrinks to a hairline down the left edge. */}
      <span className="sss-sounding" aria-hidden="true">
        <span ref={line} />
      </span>
    </>
  )
}
