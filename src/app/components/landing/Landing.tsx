import DepthGauge, { type GaugeLayer } from "@/app/components/studio/DepthGauge"
import Signal from "@/app/components/studio/Signal"
import StudioPage from "@/app/components/studio/StudioPage"
import Craft from "./Craft"
import Definition from "./Definition"
import Hero from "./Hero"
import Work from "./Work"
import "./landing.css"

/** The landing page's sections. Each one is a whole layer on the depth gauge. */
const LAYERS: GaugeLayer[] = [
  { id: "surface", name: "Surface" },
  { id: "definition", name: "Definition" },
  { id: "work", name: "Work" },
  { id: "craft", name: "Craft" },
  { id: "signal", name: "Signal" },
]

/**
 * The landing page reads as a section cut through space. The hero is the
 * surface, and each section after it is one layer further down:
 *
 *   00 Surface · 01 Definition · 02 Work · 03 Craft · 04 Signal
 *
 * Products and About pick the same scale up: they open inside layers 02 and 03.
 */
export default function Landing() {
  return (
    <StudioPage>
      <DepthGauge layers={LAYERS} />
      <Hero />
      <Definition />
      <Work />
      <Craft />
      <Signal />
    </StudioPage>
  )
}
