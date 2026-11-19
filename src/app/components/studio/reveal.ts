import { animate, onScroll, splitText, stagger, utils } from "animejs"

/** Start a reveal once the top of its trigger is 14% of the way up the viewport. */
const ENTER = "bottom-=14% top"

/**
 * Wires up the two entrance patterns shared by every section below the hero.
 * Call it from inside an anime.js scope so everything is reverted with it.
 *
 * - `[data-reveal-group]`: its `[data-reveal]` descendants fade and rise, one
 *   after another, the first time the group scrolls into view.
 * - `[data-lines]`: the text is split into lines that slide up out of a clip,
 *   the way something surfaces.
 */
export function armReveals(root: HTMLElement, reduce: boolean) {
  const groups = root.querySelectorAll<HTMLElement>("[data-reveal-group]")
  const headings = root.querySelectorAll<HTMLElement>("[data-lines]")

  if (reduce) {
    // No motion: just undo the hidden state the stylesheet applies while armed.
    utils.set(root.querySelectorAll("[data-reveal]"), { opacity: 1 })
    utils.set(headings, { opacity: 1 })
    return
  }

  groups.forEach((group) => {
    const items = group.querySelectorAll<HTMLElement>("[data-reveal]")
    if (!items.length) return
    utils.set(items, { opacity: 0, y: 26 })
    animate(items, {
      opacity: 1,
      y: 0,
      duration: 1000,
      delay: stagger(85),
      ease: "outExpo",
      autoplay: onScroll({ target: group, enter: ENTER, repeat: false }),
    })
  })

  headings.forEach((heading) => {
    // The split runs again whenever the line breaks change, so the animation
    // lives in an effect that anime.js re-runs with the fresh lines.
    splitText(heading, { lines: { wrap: "clip" } }).addEffect(({ lines }) => {
      utils.set(heading, { opacity: 1 })
      utils.set(lines, { y: "115%" })
      return animate(lines, {
        y: "0%",
        duration: 1150,
        delay: stagger(95),
        ease: "outExpo",
        autoplay: onScroll({ target: heading, enter: ENTER, repeat: false }),
      })
    })
  })
}

/** Scroll to an in-page section without a hard jump, unless motion is reduced. */
export function scrollToSection(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
}
