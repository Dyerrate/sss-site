import type { Metadata } from "next"
import AboutSections from "@/app/components/about/AboutSections"
import DepthGauge, { type GaugeLayer } from "@/app/components/studio/DepthGauge"
import PageHead from "@/app/components/studio/PageHead"
import Signal from "@/app/components/studio/Signal"
import StudioPage from "@/app/components/studio/StudioPage"

export const metadata: Metadata = {
  title: "About | Sub Spatial Studio",
  description: "Learn about Sub Spatial Studio — an indie, solo-focused spatial computing studio building for Apple Vision Pro.",
}

/** Layer 03 on the landing page is "Craft". This page is that layer, opened up. */
const LAYER = 3

const SECTIONS: GaugeLayer[] = [
  { id: "top", name: "About" },
  { id: "day-night", name: "Who" },
  { id: "vision", name: "Vision" },
  { id: "why", name: "Why" },
  { id: "developer", name: "Developer" },
  { id: "signal", name: "Signal" },
]

export default function AboutPage() {
  return (
    <StudioPage>
      <DepthGauge layers={SECTIONS} base={LAYER} />
      <PageHead
        layer={LAYER}
        title="About"
        lede="An indie studio crafting vibrant, immersive spatial experiences for Apple Vision Pro and beyond—built by an engineer who believes the future of computing is all around us."
      />
      <AboutSections />
      <Signal
        z="3.83"
        layer={LAYER}
        lede="Whether you have questions, feedback, or want to collaborate on spatial computing projects, I’d love to hear from you. Follow the studio to stay updated on new releases, behind-the-scenes content, and more."
      />
    </StudioPage>
  )
}
