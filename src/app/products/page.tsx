import type { Metadata } from "next"
import ProductsLanding from "@/app/components/ProductsLanding"
import DepthGauge, { type GaugeLayer } from "@/app/components/studio/DepthGauge"
import PageHead from "@/app/components/studio/PageHead"
import Signal from "@/app/components/studio/Signal"
import StudioPage from "@/app/components/studio/StudioPage"

export const metadata: Metadata = {
  title: "Products | Sub Spatial Studio",
  description: "Explore apps and experiences crafted by Sub Spatial Studio.",
}

/** Layer 02 on the landing page is "Work". This page is that layer, opened up. */
const LAYER = 2

const SECTIONS: GaugeLayer[] = [
  { id: "top", name: "Products" },
  { id: "poker-legends", name: "Poker" },
  { id: "connectz", name: "Connectz" },
  { id: "signal", name: "Signal" },
]

export default function ProductsPage() {
  return (
    <StudioPage>
      <DepthGauge layers={SECTIONS} base={LAYER} />
      <PageHead
        layer={LAYER}
        title="Products"
        lede="Two apps in the works. One for Apple Vision Pro, one for iPhone."
      />
      <ProductsLanding />
      <Signal
        z="2.75"
        layer={LAYER}
        lede="Curious about either app, or want to hear when they surface? I’d love to hear from you."
      />
    </StudioPage>
  )
}
