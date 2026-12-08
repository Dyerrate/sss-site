import type { Metadata, Viewport } from "next"
import "./globals.css"
import BackgroundLogo from "@/app/components/BackgroundLogo"
import ScrollResetProvider from "@/app/components/ScrollResetProvider"
import SiteNav from "@/app/components/SiteNav"
import SiteFooter from "@/app/components/SiteFooter"
import PageTransitionProvider from "@/app/components/PageTransitionProvider"

export const metadata: Metadata = {
  // Share previews need absolute addresses, for the image above all.
  metadataBase: new URL("https://subspatial.studio"),
  title: "Sub Spatial Studio",
  description:
    "An independent studio making apps for Apple Vision Pro and iPhone. Software built to live in your world, not just on a screen.",
  // The image comes from app/opengraph-image.tsx. Each page's share title and
  // description are filled in from its own, and X reuses all of it.
  openGraph: {
    type: "website",
    siteName: "Sub Spatial Studio",
    locale: "en_US",
  },
  icons: {
    icon: [{ url: "/brand/sss-logo.svg", type: "image/svg+xml" }],
    shortcut: ["/brand/sss-logo.svg"],
  },
}
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="bg-black">
      <body className="relative bg-black text-neutral-200 font-asimovian antialiased">
        <BackgroundLogo />
        <ScrollResetProvider>
          <PageTransitionProvider>
            <div className="relative z-10 min-h-screen flex flex-col">
              <SiteNav />
              <main className="flex-1">{children}</main>
              <SiteFooter />
            </div>
          </PageTransitionProvider>
        </ScrollResetProvider>
      </body>
    </html>
  )
}