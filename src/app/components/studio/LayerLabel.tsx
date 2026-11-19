type Props = {
  /** Depth below the surface, as shown: "1.00", "2.25". */
  z: string
  /** The layer this section belongs to. */
  layer: number
  name: string
}

/** The small annotation above a section: its depth, its layer, its name. */
export default function LayerLabel({ z, layer, name }: Props) {
  return (
    <p className="sss-label" data-reveal>
      <span className="sss-label__z">Z −{z}</span>
      <span className="sss-label__bar" aria-hidden="true" />
      <span>Layer {String(layer).padStart(2, "0")}</span>
      <span className="sss-label__name">{name}</span>
    </p>
  )
}
