import type { ReactNode } from "react"
import { preload } from "react-dom"
import { studioFonts } from "./fonts"
import "./studio.css"

/**
 * The wrapper every page in the studio system renders inside. It sets the
 * tokens, type and backdrop (everything under `.sss` in studio.css) and slides
 * the page up beneath the site nav.
 *
 * Pages that use it should also be listed in BackgroundLogo.tsx, so the ambient
 * logo behind the older pages does not show through.
 */
export default function StudioPage({ children }: { children: ReactNode }) {
  // Headlines wait for the brand typeface before animating in, so fetch it early.
  preload("/fonts/Asimovian-Regular.ttf", { as: "font", type: "font/ttf", crossOrigin: "anonymous" })

  return (
    <div className={`sss ${studioFonts}`}>
      {/* Without scripts nothing would run the first-paint intros, so show their end state. */}
      <noscript>
        <style>{`.sss [data-intro],.sss [data-intro-root] .sss-ch{opacity:1!important;transform:none!important;animation:none!important}`}</style>
      </noscript>
      {children}
    </div>
  )
}
