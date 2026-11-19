"use client"

import { animate, onScroll, splitText, stagger } from "animejs"
import { ArrowUpRight } from "./icons"
import LayerLabel from "./LayerLabel"
import { armReveals } from "./reveal"
import { useAnimeScope } from "./useAnimeScope"

const EMAIL = "creative@subspatial.studio"

const SOCIALS = [
  { label: "X", href: "https://x.com/SubSpatialS" },
  { label: "Instagram", href: "https://www.instagram.com/subspatialstudio/" },
  { label: "GitHub", href: "https://github.com/subspatialstudio" },
]

const RINGS = 5

type Props = {
  /** Depth and layer shown in the annotation. Defaults to the landing page's layer 04. */
  z?: string
  layer?: number
  /** The line under the heading. */
  lede?: string
}

/**
 * The contact block that closes every studio page: the deepest point, where
 * the glow comes from, and how to reach the studio.
 */
export default function Signal({
  z = "4.00",
  layer = 4,
  lede = "Questions, feedback, or a spatial project to build together. I’d love to hear from you.",
}: Props) {
  const root = useAnimeScope<HTMLElement>((scope, section) => {
    const { reduce, fine } = scope.matches
    armReveals(section, reduce)
    if (reduce) return

    // Rings leave the core one after another, like a signal going out.
    animate(".sss-signal__ring", {
      scale: [0.12, 1],
      opacity: [
        { to: 0.7, duration: 500, ease: "outQuad" },
        { to: 0, duration: 5500, ease: "outSine" },
      ],
      duration: 6000,
      delay: stagger(1200),
      ease: "outQuad",
      loop: true,
      autoplay: onScroll({ target: section, sync: "resume pause" }),
    })
    animate(".sss-signal__core", {
      opacity: [0.7, 1],
      scale: [0.96, 1.04],
      duration: 3600,
      ease: "inOutSine",
      loop: true,
      alternate: true,
      autoplay: onScroll({ target: section, sync: "resume pause" }),
    })

    // With a mouse, the address ripples under the pointer.
    if (!fine) return
    const mail = section.querySelector<HTMLElement>(".sss-mail")!
    const { chars } = splitText(mail.querySelector<HTMLElement>(".sss-mail__text")!, { chars: true })
    const wave = () =>
      animate(chars, {
        y: [
          { to: "-14%", duration: 220, ease: "outQuad" },
          { to: "0%", duration: 520, ease: "outBounce" },
        ],
        delay: stagger(16),
      })
    mail.addEventListener("pointerenter", wave)
    return () => mail.removeEventListener("pointerenter", wave)
  })

  return (
    <section ref={root} id="signal" className="sss-sec sss-signal" aria-labelledby="sss-signal-title">
      <div className="sss-signal__field" aria-hidden="true">
        {Array.from({ length: RINGS }, (_, index) => (
          <span className="sss-signal__ring" key={index} />
        ))}
        <span className="sss-signal__core" />
      </div>

      <div className="sss-wrap">
        <header className="sss-head" data-reveal-group>
          <LayerLabel z={z} layer={layer} name="Signal" />
          <h2 id="sss-signal-title" className="sss-title" data-lines>
            Open a channel
          </h2>
          <p className="sss-lede" data-reveal>
            {lede}
          </p>
        </header>

        <div data-reveal-group>
          <p data-reveal>
            <a className="sss-mail" href={`mailto:${EMAIL}`}>
              <span className="sss-mail__text">{EMAIL}</span>
            </a>
          </p>
          <ul className="sss-social">
            {SOCIALS.map(({ label, href }) => (
              <li key={label} data-reveal>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                  <ArrowUpRight />
                  <span className="sss-sr"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
