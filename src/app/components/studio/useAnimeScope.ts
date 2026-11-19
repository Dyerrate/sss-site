"use client"

import { useEffect, useRef } from "react"
import { createScope, type Scope } from "animejs"

/**
 * Media queries every landing section can branch on through `scope.matches`.
 * When one of them flips, anime.js reverts the scope and runs the setup again,
 * so a section never has to listen for the change itself.
 */
export const MEDIA = {
  /** The visitor asked for less motion. */
  reduce: "(prefers-reduced-motion: reduce)",
  /** Phone-sized layout. */
  compact: "(max-width: 767px)",
  /** A mouse or trackpad that can hover. */
  fine: "(hover: hover) and (pointer: fine)",
  /** Too little height to pin the hero. Mirrors the query in landing.css. */
  short: "(max-height: 559px)",
} as const

export type LandingScope = Scope & { matches: Record<keyof typeof MEDIA, boolean> }

type Setup<T extends HTMLElement> = (scope: LandingScope, root: T) => void | (() => void)

/**
 * Runs `setup` inside an anime.js scope rooted at the returned ref.
 *
 * - String selectors passed to anime.js resolve inside the root only.
 * - Everything created in `setup` (animations, timelines, scroll observers,
 *   text splits) is reverted on unmount.
 * - The root carries `data-armed` while the scope is live. The stylesheet only
 *   hides to-be-revealed content under that attribute, so if the script never
 *   runs, or setup throws, the content stays readable.
 */
export function useAnimeScope<T extends HTMLElement>(setup: Setup<T>) {
  const ref = useRef<T>(null)
  const setupRef = useRef(setup)

  useEffect(() => {
    const root = ref.current
    if (!root) return

    root.setAttribute("data-armed", "")
    const scope = createScope({ root, mediaQueries: MEDIA })

    scope.add((self) => {
      try {
        return setupRef.current(self as LandingScope, root)
      } catch (error) {
        root.removeAttribute("data-armed")
        console.error("[landing] animation setup failed", error)
      }
    })

    return () => {
      scope.revert()
      root.removeAttribute("data-armed")
    }
  }, [])

  return ref
}
