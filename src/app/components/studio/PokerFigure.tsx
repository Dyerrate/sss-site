"use client"

import { animate, createAnimatable, createTimeline, onScroll, spring, stagger, utils } from "animejs"
import { Heart } from "./icons"
import { useAnimeScope } from "./useAnimeScope"

const HAND = ["10", "J", "Q", "K", "A"]
const CHIP_COUNT = 6

/** Where card `index` rests in the fan. Percentages are of the card's own size. */
function slot(index: number) {
  const k = index - (HAND.length - 1) / 2
  return { x: `${k * 62}%`, y: `${Math.abs(k) ** 1.7 * 6}%`, rotate: k * 8.5 }
}

/** Where every card waits before it is dealt. */
const DECK = { x: "265%", y: "-62%", rotate: 36, scale: 0.84, opacity: 0 }

/** One poker chip: a top face, a rim, and edge stripes that follow the rim. */
function Chip({ index }: { index: number }) {
  const cy = 122 - index * 13
  const ember = index % 2 === 0
  const stripes = [-28, -14, 0, 14, 28].map((dx) => {
    const y = cy + 14 * Math.sqrt(1 - (dx / 40) ** 2)
    return `M${60 + dx} ${y.toFixed(1)}v10`
  })
  return (
    <g className="sss-chips__chip">
      <path
        d={`M20 ${cy}v10a40 14 0 0 0 80 0v-10`}
        fill={ember ? "#b23a1c" : "#17120f"}
        stroke={ember ? "#7e2610" : "rgb(242 237 230 / 0.28)"}
      />
      <path d={stripes.join("")} stroke={ember ? "#f2ede6" : "#fe5430"} strokeWidth="3" opacity={ember ? 0.85 : 0.9} />
      <ellipse
        cx="60"
        cy={cy}
        rx="40"
        ry="14"
        fill={ember ? "#fe5430" : "#221b17"}
        stroke={ember ? "#ff9a78" : "rgb(242 237 230 / 0.34)"}
      />
      <ellipse
        cx="60"
        cy={cy}
        rx="27"
        ry="9.4"
        fill="none"
        stroke={ember ? "rgb(21 17 14 / 0.4)" : "rgb(254 84 48 / 0.7)"}
      />
    </g>
  )
}

/** Fig. 2. A royal flush dealt into the air above the table. */
export default function PokerFigure() {
  const root = useAnimeScope<HTMLDivElement>((scope, figure) => {
    const { reduce, fine } = scope.matches
    const cards = [...figure.querySelectorAll<HTMLElement>(".sss-card")]
    const table = figure.querySelector<HTMLElement>(".sss-poker__table")!
    const again = figure.querySelector<HTMLButtonElement>(".sss-poker__again")!

    // Function values: anime.js calls these once per card with its index.
    const rest = {
      x: (_card?: unknown, i = 0) => slot(i).x,
      y: (_card?: unknown, i = 0) => slot(i).y,
      rotate: (_card?: unknown, i = 0) => slot(i).rotate,
      scale: 1,
      opacity: 1,
    }

    if (reduce) {
      utils.set(cards, rest)
      return
    }

    // First deal: wait in the deck, then land in the fan as the figure scrolls in.
    utils.set(cards, DECK)
    utils.set(".sss-chips__chip", { y: -150, opacity: 0 })
    createTimeline({ autoplay: onScroll({ target: figure, enter: "bottom-=22% top", repeat: false }) })
      .add(".sss-chips__chip", { y: 0, opacity: 1, duration: 900, delay: stagger(70), ease: "outBounce" }, 0)
      .add(cards, { ...rest, duration: 1150, delay: stagger(110), ease: "outExpo" }, 250)

    // After that the hand just hangs there, breathing.
    animate(".sss-card__face", {
      y: [-4, 4],
      duration: 2800,
      delay: stagger(190),
      ease: "inOutSine",
      loop: true,
      alternate: true,
    })

    // "Deal again" sweeps the hand back to the deck and deals it fresh.
    const redeal = () => {
      createTimeline()
        .add(cards, { ...DECK, duration: 420, delay: stagger(40, { reversed: true }), ease: "inQuad" }, 0)
        .add(cards, { ...rest, duration: 1150, delay: stagger(110), ease: "outExpo" }, "+=140")
    }
    again.addEventListener("click", redeal)

    if (!fine) return () => again.removeEventListener("click", redeal)

    // With a mouse: the whole table leans to the pointer, and the card under it lifts.
    const lean = createAnimatable(table, { rotateX: 800, rotateY: 800, ease: "out(3)" })
    const onMove = (event: PointerEvent) => {
      const box = figure.getBoundingClientRect()
      lean.rotateY(((event.clientX - box.left) / box.width - 0.5) * 16)
      lean.rotateX(((event.clientY - box.top) / box.height - 0.5) * -12)
    }
    const onLeave = () => {
      lean.rotateX(0)
      lean.rotateY(0)
    }
    figure.addEventListener("pointermove", onMove)
    figure.addEventListener("pointerleave", onLeave)

    const bounce = spring({ stiffness: 260, damping: 16 })
    const lifts = cards.map((card, index) => {
      const home = slot(index)
      const up = () =>
        animate(card, { y: `${parseFloat(home.y) - 16}%`, rotate: home.rotate * 0.7, scale: 1.06, ease: bounce })
      const down = () => animate(card, { y: home.y, rotate: home.rotate, scale: 1, ease: bounce })
      card.addEventListener("pointerenter", up)
      card.addEventListener("pointerleave", down)
      return () => {
        card.removeEventListener("pointerenter", up)
        card.removeEventListener("pointerleave", down)
      }
    })

    return () => {
      again.removeEventListener("click", redeal)
      figure.removeEventListener("pointermove", onMove)
      figure.removeEventListener("pointerleave", onLeave)
      lifts.forEach((off) => off())
    }
  })

  return (
    <div ref={root} className="sss-poker">
      <div className="sss-poker__scene" role="img" aria-label="A royal flush in hearts, dealt above a poker table beside a stack of chips">
        <div className="sss-poker__table" aria-hidden="true">
          <div className="sss-poker__felt" />
          <svg className="sss-chips" viewBox="0 0 120 150">
            {Array.from({ length: CHIP_COUNT }, (_, index) => (
              <Chip index={index} key={index} />
            ))}
          </svg>
          <div className="sss-poker__hand">
            {HAND.map((rank) => (
              <div className="sss-card" key={rank}>
                <div className="sss-card__face">
                  <span className="sss-card__corner">
                    <b>{rank}</b>
                    <Heart />
                  </span>
                  <Heart className="sss-card__pip" />
                  <span className="sss-card__corner sss-card__corner--flip">
                    <b>{rank}</b>
                    <Heart />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <button type="button" className="sss-poker__again">
        Deal again
      </button>
    </div>
  )
}
