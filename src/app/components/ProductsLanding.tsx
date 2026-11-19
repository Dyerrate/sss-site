"use client"

import Image from "next/image"
import TransitionLink from "@/app/components/TransitionLink"
import ConnectzPlanet from "@/app/components/studio/ConnectzPlanet"
import { ArrowRight } from "@/app/components/studio/icons"
import LayerLabel from "@/app/components/studio/LayerLabel"
import PokerFigure from "@/app/components/studio/PokerFigure"
import { armReveals } from "@/app/components/studio/reveal"
import { useAnimeScope } from "@/app/components/studio/useAnimeScope"
import "@/app/components/studio/projects.css"

const POKER_SPECS = [
  { label: "Platform", value: "Apple Vision Pro" },
  { label: "Status", value: "Coming soon" },
  { label: "Format", value: "Spatial tabletop poker" },
]

const POKER_BUILT_FOR = ["Quick hands", "Cinematic lighting", "Satisfying interactions"]

const CONNECTZ_SPECS = [
  { label: "Platform", value: "iPhone" },
  { label: "Status", value: "Coming soon" },
  { label: "Requires", value: "iCloud sign-in" },
]

const CONNECTZ_FEATURES = [
  {
    title: "Meet travelers",
    body: "Discover people exploring the same destinations. Spontaneous connections — no algorithm, no feed, just real moments.",
  },
  {
    title: "Explore together",
    body: "Share itineraries, tips, and meetup points with your travel connections — all within the app, all on your terms.",
  },
  {
    title: "Private by design",
    body: "No profile harvesting, no trackers. Everything you share lives in CloudKit — private, encrypted, and on your device.",
  },
]

function Specs({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="sss-spec" data-reveal>
      {rows.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * The two product sheets on the Products page (layer 02, opened up). Each one
 * pairs the product's animated figure with everything known about it so far.
 * The page head and the contact block around them are added in products/page.tsx.
 */
export default function ProductsLanding() {
  const root = useAnimeScope<HTMLDivElement>((scope, sheets) => {
    armReveals(sheets, scope.matches.reduce)
  })

  return (
    <div ref={root}>
      <section id="poker-legends" className="sss-sheet" aria-labelledby="sss-sheet-poker">
        <div className="sss-wrap">
          <div data-reveal-group>
            <LayerLabel z="2.25" layer={2} name="Poker Legends" />
          </div>

          <div className="sss-sheet__grid">
            <figure className="sss-proj__fig" data-reveal-group>
              <div className="sss-proj__stage" data-reveal>
                <PokerFigure />
              </div>
              <figcaption className="sss-cap" data-reveal>
                <b>Fig. 1</b>
                <span>A hand, dealt in mid-air.</span>
              </figcaption>
            </figure>

            <div data-reveal-group>
              <p className="sss-proj__meta" data-reveal>
                <span className="sss-chip">Coming soon</span>
                <span>Apple Vision Pro</span>
              </p>
              <h2 id="sss-sheet-poker" className="sss-sheet__name" data-reveal>
                Poker Legends
              </h2>
              <p className="sss-proj__desc" data-reveal>
                A premium tabletop casino experience designed exclusively for Vision Pro. A polished, spatial take on
                classic poker nights.
              </p>

              <Specs rows={POKER_SPECS} />

              <div className="sss-sheet__block" data-reveal>
                <h3 className="sss-sheet__kicker">Built for</h3>
                <ul className="sss-tags">
                  {POKER_BUILT_FOR.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <p className="sss-sheet__note" data-reveal>
                Product details are being finalized. This page will expand with gameplay, features and release info.
              </p>

              <details className="sss-legal" data-reveal>
                <summary>Entertainment purposes only</summary>
                <p>
                  Poker Legends is a social casino game for entertainment purposes only. This app does not offer real
                  money gambling or an opportunity to win real money or prizes. Practice or success at social gaming
                  does not imply future success at real money gambling.
                </p>
              </details>
            </div>
          </div>
        </div>
      </section>

      <section
        id="connectz"
        className="sss-sheet sss-sheet--flip sss-proj--connectz"
        aria-labelledby="sss-sheet-connectz"
      >
        <div className="sss-wrap">
          <div data-reveal-group>
            <LayerLabel z="2.50" layer={2} name="Connectz" />
          </div>

          <div className="sss-sheet__grid">
            <figure className="sss-proj__fig" data-reveal-group>
              <div className="sss-proj__stage sss-proj__stage--round" data-reveal>
                <ConnectzPlanet />
                <Image
                  src="/brand/connectz-logo.svg"
                  alt="Connectz app icon"
                  width={72}
                  height={72}
                  className="sss-proj__badge"
                />
              </div>
              <figcaption className="sss-cap" data-reveal>
                <b>Fig. 2</b>
                <span>Travelers finding each other, all the way round.</span>
              </figcaption>
            </figure>

            <div data-reveal-group>
              <p className="sss-proj__meta" data-reveal>
                <span className="sss-chip">Coming soon</span>
                <span>iPhone</span>
              </p>
              <h2 id="sss-sheet-connectz" className="sss-sheet__name" data-reveal>
                Connectz
              </h2>
              <p className="sss-proj__desc" data-reveal>
                Meet fellow travelers, explore together and stay connected, with zero data tracking and everything
                stored privately in CloudKit.
              </p>

              <Specs rows={CONNECTZ_SPECS} />

              <ol className="sss-feats" data-reveal>
                {CONNECTZ_FEATURES.map(({ title, body }) => (
                  <li key={title}>
                    <div>
                      <h3>{title}</h3>
                      <p>{body}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="sss-sheet__links" data-reveal>
                <TransitionLink className="sss-link" href="/products/connectz">
                  Open the Connectz page
                  <ArrowRight />
                </TransitionLink>
                <TransitionLink className="sss-sheet__minor" href="/products/connectz/privacypolicy">
                  Privacy policy
                </TransitionLink>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
