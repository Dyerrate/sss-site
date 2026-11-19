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

/** Layer 02. The two apps the studio is bringing up to release. */
export default function Work() {
  const root = useAnimeScope<HTMLElement>((scope, section) => {
    armReveals(section, scope.matches.reduce)
  })

  return (
    <section ref={root} id="work" className="sss-sec sss-work" aria-labelledby="sss-work-title">
      <div className="sss-wrap">
        <header className="sss-head" data-reveal-group>
          <LayerLabel z="2.00" layer={2} name="Work" />
          <h2 id="sss-work-title" className="sss-title" data-lines>
            Now surfacing
          </h2>
          <p className="sss-lede" data-reveal>
            Two apps on their way up to the App Store.
          </p>
        </header>

        <article className="sss-proj" aria-labelledby="sss-proj-poker">
          <figure className="sss-proj__fig" data-reveal-group>
            <div className="sss-proj__stage" data-reveal>
              <PokerFigure />
            </div>
            <figcaption className="sss-cap" data-reveal>
              <b>Fig. 2</b>
              <span>A hand, dealt in mid-air.</span>
            </figcaption>
          </figure>

          <div className="sss-proj__text" data-reveal-group>
            <p className="sss-proj__meta" data-reveal>
              <span className="sss-chip">Coming soon</span>
              <span>Apple Vision Pro</span>
            </p>
            <h3 id="sss-proj-poker" className="sss-proj__name" data-reveal>
              Poker Legends
            </h3>
            <p className="sss-proj__desc" data-reveal>
              A premium tabletop casino experience designed exclusively for Vision Pro. A polished, spatial take on
              classic poker nights, built for quick hands, cinematic lighting and satisfying interactions.
            </p>
            <p data-reveal>
              <TransitionLink className="sss-link" href="/products">
                View Poker Legends
                <ArrowRight />
              </TransitionLink>
            </p>
            <details className="sss-legal" data-reveal>
              <summary>Entertainment purposes only</summary>
              <p>
                Poker Legends is a social casino game for entertainment purposes only. This app does not offer real
                money gambling or an opportunity to win real money or prizes. Practice or success at social gaming does
                not imply future success at real money gambling.
              </p>
            </details>
          </div>
        </article>

        <article className="sss-proj sss-proj--flip sss-proj--connectz" aria-labelledby="sss-proj-connectz">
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
              <b>Fig. 3</b>
              <span>Travelers finding each other, all the way round.</span>
            </figcaption>
          </figure>

          <div className="sss-proj__text" data-reveal-group>
            <p className="sss-proj__meta" data-reveal>
              <span className="sss-chip">Coming soon</span>
              <span>iPhone</span>
            </p>
            <h3 id="sss-proj-connectz" className="sss-proj__name" data-reveal>
              Connectz
            </h3>
            <p className="sss-proj__desc" data-reveal>
              Meet fellow travelers, explore together and stay connected, with zero data tracking and everything stored
              privately in CloudKit.
            </p>
            <p data-reveal>
              <TransitionLink className="sss-link" href="/products/connectz">
                View Connectz
                <ArrowRight />
              </TransitionLink>
            </p>
          </div>
        </article>
      </div>
    </section>
  )
}
