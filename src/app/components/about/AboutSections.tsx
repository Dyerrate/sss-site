"use client"

import Image from "next/image"
import LayerLabel from "@/app/components/studio/LayerLabel"
import { armReveals } from "@/app/components/studio/reveal"
import { useAnimeScope } from "@/app/components/studio/useAnimeScope"
import DayNightFigure from "./DayNightFigure"
import "./about.css"

/** About sits in layer 03 (see about/page.tsx). */
const LAYER = 3

const PRINCIPLES = [
  {
    title: "Spatial Interaction",
    body: "Comfortable, readable UI with tactile feedback designed for natural gestures.",
  },
  {
    title: "3D-First Design",
    body: "Cinematic lighting, vibrant materials, and purposeful motion.",
  },
  {
    title: "Production Quality",
    body: "Enterprise-grade engineering applied to every release.",
  },
]

const STANCES = [
  {
    title: "Indie Spirit",
    body: "No committee approvals or endless meetings. Ideas move from concept to prototype fast, with the freedom to experiment and take creative risks that larger teams often can’t.",
  },
  {
    title: "Professional Craft",
    body: "Full-time engineering work means understanding what production-quality software looks like. That standard carries over into every app—clean architecture, thorough testing, and reliable performance.",
  },
]

const TOOLS = [
  { name: "Swift", use: "Native visionOS development with SwiftUI and RealityKit" },
  { name: "Unity", use: "Cross-platform XR experiences with PolySpatial" },
  { name: "Blender", use: "Custom 3D assets and spatial environments" },
]

/**
 * The body of the About page: who is behind the studio, what it is aiming for,
 * why spatial, and the developer. The page head and the contact block around
 * these sections are added in about/page.tsx.
 */
export default function AboutSections() {
  const root = useAnimeScope<HTMLDivElement>((scope, sections) => {
    armReveals(sections, scope.matches.reduce)
  })

  return (
    <div ref={root}>
      <section id="day-night" className="sss-sec sss-about" aria-labelledby="sss-about-day">
        <div className="sss-wrap sss-about__split">
          <div>
            <header data-reveal-group>
              <LayerLabel z="3.17" layer={LAYER} name="Who" />
              <h2 id="sss-about-day" className="sss-title sss-title--md" data-lines>
                Engineer by day, creator by night
              </h2>
            </header>
            <div className="sss-about__prose" data-reveal-group>
              <p className="sss-body" data-reveal>
                Behind Sub Spatial Studio is a full-time software engineer who channels years of professional
                experience into building polished spatial applications. The discipline of enterprise engineering meets
                the creative freedom of indie development.
              </p>
              <h3 className="sss-about__sub" data-reveal>
                Vibrant visionOS experiences
              </h3>
              <p className="sss-body" data-reveal>
                Spatial computing opens up a canvas unlike anything before it. Every app here is designed to pop with
                color, depth, and life—creating moments that feel magical while remaining intuitive and comfortable.
              </p>
            </div>
          </div>

          <figure className="sss-about__fig" data-reveal-group>
            <div data-reveal>
              <DayNightFigure />
            </div>
            <figcaption className="sss-cap" data-reveal>
              <b>Fig. 1</b>
              <span>Above the line, the day job. Below it, the studio.</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="vision" className="sss-sec sss-about" aria-labelledby="sss-about-vision">
        <div className="sss-wrap">
          <header data-reveal-group>
            <LayerLabel z="3.33" layer={LAYER} name="Vision" />
            <h2 id="sss-about-vision" className="sss-title sss-title--md" data-lines>
              The vision
            </h2>
          </header>
          <div className="sss-about__prose" data-reveal-group>
            <p className="sss-statement" data-reveal>
              Great AR/VR apps feel intentional: the lighting, the scale, the sound, and the motion all work together.
            </p>
            <p className="sss-body" data-reveal>
              Sub Spatial Studio is focused on building experiences that are fun, polished, and designed to feel at
              home in mixed reality—bridging professional engineering standards with bold creative vision.
            </p>
          </div>

          <ol className="sss-principles" data-reveal-group>
            {PRINCIPLES.map(({ title, body }) => (
              <li key={title} data-reveal>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="why" className="sss-sec sss-about" aria-labelledby="sss-about-why">
        <div className="sss-wrap">
          <header data-reveal-group>
            <LayerLabel z="3.50" layer={LAYER} name="Philosophy" />
            <h2 id="sss-about-why" className="sss-title sss-title--md" data-lines>
              Why spatial?
            </h2>
          </header>
          <div className="sss-about__prose" data-reveal-group>
            <p className="sss-statement" data-reveal>
              After years of building software that lives behind flat screens, spatial computing feels like the natural
              evolution—apps that exist <em>in</em> your world, not just on it.
            </p>
            <p className="sss-body" data-reveal>
              visionOS represents a paradigm shift, and being part of that early wave is both a privilege and a
              responsibility.
            </p>
          </div>

          <div className="sss-stances" data-reveal-group>
            {STANCES.map(({ title, body }) => (
              <article key={title} data-reveal>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>

          <div className="sss-tools" data-reveal-group>
            <h3 className="sss-tools__kicker" data-reveal>
              Built with
            </h3>
            <ul>
              {TOOLS.map(({ name, use }) => (
                <li key={name} data-reveal>
                  <span className="sss-tools__name">{name}</span>
                  <span className="sss-tools__use">{use}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="developer" className="sss-sec sss-about" aria-labelledby="sss-about-dev">
        <div className="sss-wrap">
          <header data-reveal-group>
            <LayerLabel z="3.67" layer={LAYER} name="Developer" />
          </header>
          <div className="sss-dev" data-reveal-group>
            <div className="sss-dev__photo" data-reveal>
              <Image
                src="/brand/headshotImg.png"
                alt="Portrait of the developer behind Sub Spatial Studio"
                width={480}
                height={480}
                sizes="(max-width: 767px) 160px, 240px"
              />
            </div>
            <div>
              <h2 id="sss-about-dev" className="sss-title sss-title--md" data-reveal>
                Hi, I’m the developer behind Sub Spatial Studio
              </h2>
              <p className="sss-body sss-dev__body" data-reveal>
                By day, I’m a software engineer building production systems. By night, I’m channeling that same
                discipline into creating vibrant AR/VR experiences that push what’s possible on visionOS. From Swift
                and RealityKit to Unity and custom 3D work—I handle design, code, and assets with a focus on craft.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
