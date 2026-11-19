import { Geist, Geist_Mono } from "next/font/google"

// Asimovian (the brand face, loaded in globals.css) carries the display type.
// These two do the reading and the annotating. They reach the page as CSS
// variables on the .sss wrapper, so pages outside the studio system keep their
// own type.
const body = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" })
const annotation = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" })

/** Class names that define --font-geist-sans and --font-geist-mono. */
export const studioFonts = `${body.variable} ${annotation.variable}`
