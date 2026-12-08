import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import { SpaceMesh } from "@/app/components/landing/SpaceMesh"
import { SvgCanvas } from "@/app/components/landing/SvgCanvas"

/**
 * The picture shown when a link to the site is shared: in messages, on social
 * networks, in Slack and Discord. Next generates it when the site is built,
 * serves it at /opengraph-image, and points every page's og:image and
 * twitter:image tags at it.
 *
 * It is the home page's hero in one frame. The plane of space is half-way
 * through its turn to edge-on, the section line A–A′ runs across it, and SUB
 * has already gone through the surface and hangs beneath it in ember outline.
 * The plane is drawn by the hero's own SpaceMesh, so the two always match.
 */

export const alt =
  "Sub Spatial Studio. The word SUBSPATIAL on a section line drawn across a plane of space. SUB has sunk through the surface and hangs beneath the line in ember outline."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const { width: W, height: H } = size

// Studio colours, as in studio/studio.css.
const VOID = "#070605"
const BONE = "#f2ede6"
const ASH = "#b0a79d"
const DUST = "#8c847b"
const EMBER = "#fe5430"

/** Space kept clear around the edges for the annotations. */
const MARGIN = 64

// The wordmark is set the way the hero sets it (landing.css), using Asimovian's
// own measurements, in em: cap height, advance widths, and where the ink starts and ends.
const FS = 168
const CAP = FS * 0.7031
const GAP = FS * 0.085
/** One cap height and the gaps either side of the line: how far SUB has dropped. */
const DROP = CAP + GAP * 2 + 1
const SUB_EM = 1.768
const WORD_EM = 5.479
const INK_LEFT_EM = 0.031
const INK_RIGHT_EM = 5.46

/** The section line A–A′. SPATIAL stands on it, SUB hangs beneath it. */
const LINE_Y = 312
/** The word is centred on its ink, not its advance. */
const WORD_X = Math.round((W - (INK_RIGHT_EM - INK_LEFT_EM) * FS) / 2 - INK_LEFT_EM * FS)
const WORD_TOP = LINE_Y - GAP - CAP
/** Where SUB went through, and so where the plane is pressed down. */
const SUB_X = WORD_X + (SUB_EM * FS) / 2

/** How far the plane has turned: 1 is seen from above, 0 is edge-on. */
const TILT = 0.55
/** A moment in the plane's idle swell, in seconds. Any will do; this one reads well. */
const TIME = 2.6

const WELL_Y = LINE_Y + 6
const WELL_DEPTH = 1

const signed = (value: number) => `${value < 0 ? "−" : "+"}${Math.abs(value).toFixed(2)}`

// Under the plane: the glow that lights up beneath the line once SUB is through.
// Over it: the line itself, fading out at both ends.
const UNDER =
  `<defs>` +
  `<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${SUB_X} ${LINE_Y}) scale(${W * 0.64} ${H - LINE_Y})">` +
  `<stop offset="0" stop-color="${EMBER}" stop-opacity="0.26"/><stop offset="0.7" stop-color="${EMBER}" stop-opacity="0"/>` +
  `</radialGradient>` +
  `<linearGradient id="band" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="${EMBER}" stop-opacity="0.08"/><stop offset="0.5" stop-color="${EMBER}" stop-opacity="0"/>` +
  `</linearGradient>` +
  `<linearGradient id="line" x1="0" y1="0" x2="1" y2="0">` +
  `<stop offset="0" stop-color="${BONE}" stop-opacity="0"/><stop offset="0.05" stop-color="${BONE}" stop-opacity="0.55"/>` +
  `<stop offset="0.95" stop-color="${BONE}" stop-opacity="0.55"/><stop offset="1" stop-color="${BONE}" stop-opacity="0"/>` +
  `</linearGradient>` +
  `</defs>` +
  `<rect x="0" y="${LINE_Y}" width="${W}" height="${H - LINE_Y}" fill="url(#glow)"/>` +
  `<rect x="0" y="${LINE_Y}" width="${W}" height="${H - LINE_Y}" fill="url(#band)"/>`
const OVER =
  `<defs>` +
  `<radialGradient id="vignette" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${W / 2} ${LINE_Y}) scale(${W * 0.62} ${H * 0.72})">` +
  `<stop offset="0.55" stop-color="${VOID}" stop-opacity="0"/><stop offset="1" stop-color="${VOID}" stop-opacity="0.75"/>` +
  `</radialGradient>` +
  `</defs>` +
  `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#vignette)"/>` +
  `<rect x="0" y="${LINE_Y - 0.5}" width="${W}" height="1" fill="url(#line)"/>`

/** The plane of space, as an SVG data URL, drawn by the hero's own code. */
function surface() {
  const ctx = new SvgCanvas()
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement
  const mesh = new SpaceMesh(canvas)
  mesh.resize(W, H, LINE_Y, 1)
  Object.assign(mesh.state, { tilt: TILT, reveal: 1, alpha: 1, swell: 0.85, wellX: SUB_X, wellY: WELL_Y, wellDepth: WELL_DEPTH })

  // The waves SUB sent out when it broke the surface: one close in, one further out.
  mesh.spawnRipple(SUB_X, LINE_Y, 0.9).radius = 6
  mesh.spawnRipple(SUB_X, LINE_Y, 0.45).radius = 15

  mesh.render(TIME)
  const svg = ctx.toSvg(W, H, { under: UNDER, over: OVER })
  return { url: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, halfHeight: mesh.halfHeight }
}

/**
 * One weight of a Google font as TrueType, the format the image renderer reads.
 * The site already loads these fonts from Google when it builds. If they cannot
 * be fetched, the image is still made, with the annotations in Asimovian.
 */
async function googleFont(family: string, weight: number) {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)
    const url = (await css.text()).match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1]
    if (!url) return null
    const font = await fetch(url)
    return font.ok ? await font.arrayBuffer() : null
  } catch {
    return null
  }
}

/** A section mark at one end of the line: a letter in a small ember ring. */
function Mark({ left, label }: { left: number; label: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top: LINE_Y - 12,
        width: 24,
        height: 24,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
        border: "1px solid rgba(254, 84, 48, 0.75)",
        background: VOID,
        color: EMBER,
        fontSize: 10,
      }}
    >
      {label}
    </div>
  )
}

export default async function Image() {
  const [display, annotation, body] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/Asimovian-Regular.ttf")),
    googleFont("Geist Mono", 500),
    googleFont("Geist", 400),
  ])
  const plane = surface()

  // The hero's live readout, frozen where the well is: X and Y across the plane, Z how deep it goes.
  const readout = [
    ["X", signed((SUB_X / W) * 2 - 1)],
    ["Y", signed(-(WELL_Y - LINE_Y) / plane.halfHeight)],
    ["Z", signed(-WELL_DEPTH * 0.5)],
  ]

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          position: "relative",
          background: VOID,
          color: BONE,
          fontFamily: "Geist Mono",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: W,
            height: H,
            backgroundImage: `url(${plane.url})`,
            backgroundSize: `${W}px ${H}px`,
          }}
        />

        {/* The hero's top row: the figure label and the readout. */}
        <div
          style={{
            position: "absolute",
            top: 40,
            left: MARGIN,
            right: MARGIN,
            display: "flex",
            justifyContent: "space-between",
            fontSize: 14,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: DUST,
          }}
        >
          <div style={{ display: "flex", gap: 14 }}>
            <span style={{ color: EMBER }}>Fig. 0</span>
            <span>Section A–A′</span>
          </div>
          <div style={{ display: "flex", gap: 22 }}>
            {readout.map(([axis, value]) => (
              <div key={axis} style={{ display: "flex", gap: 8 }}>
                <span>{axis}</span>
                <span style={{ color: ASH }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* "Studio", spaced out and set flush with the end of the word. */}
        <div
          style={{
            position: "absolute",
            top: WORD_TOP - GAP * 0.9 - 15,
            // The letter-spacing trails the last letter too, so let it hang past the word's end.
            right: W - (WORD_X + WORD_EM * FS) - 4,
            display: "flex",
            fontSize: 15,
            lineHeight: 1,
            letterSpacing: "0.5em",
            color: ASH,
          }}
        >
          STUDIO
        </div>

        {/* The wordmark: SPATIAL on the line, SUB dropped one cap height beneath it. */}
        <div
          style={{
            position: "absolute",
            left: WORD_X,
            top: WORD_TOP,
            display: "flex",
            fontFamily: "Asimovian",
            fontSize: FS,
            lineHeight: 0.7,
          }}
        >
          <div
            style={{
              display: "flex",
              transform: `translateY(${DROP}px)`,
              color: "rgba(7, 6, 5, 0.6)",
              WebkitTextStroke: `2.3px ${EMBER}`,
              // A tight glow and a wide one, so the outline still reads in a small preview.
              textShadow: "0 0 5px rgba(254, 84, 48, 0.8), 0 0 22px rgba(254, 84, 48, 0.5)",
            }}
          >
            SUB
          </div>
          <div style={{ display: "flex", color: BONE }}>SPATIAL</div>
        </div>

        <Mark left={19} label="A" />
        <Mark left={W - 19 - 24} label="A′" />

        {/* What the studio makes, and where to find it. */}
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            right: MARGIN,
            bottom: 44,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <div style={{ display: "flex", maxWidth: 520, fontFamily: "Geist", fontSize: 22, lineHeight: 1.45, color: ASH }}>
            An independent studio making apps for Apple Vision Pro and iPhone.
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
            <div style={{ display: "flex", fontSize: 17, letterSpacing: "0.06em", color: BONE }}>subspatial.studio</div>
            <div style={{ width: "100%", height: 1, background: EMBER }} />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Asimovian", data: display, weight: 400, style: "normal" },
        ...(annotation ? [{ name: "Geist Mono", data: annotation, weight: 500 as const, style: "normal" as const }] : []),
        ...(body ? [{ name: "Geist", data: body, weight: 400 as const, style: "normal" as const }] : []),
      ],
    },
  )
}
