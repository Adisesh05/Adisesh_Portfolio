import type { Metadata, Viewport } from 'next'
import {
  Instrument_Sans,
  Instrument_Serif,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Noto_Serif_Devanagari,
  Noto_Serif_Kannada,
  Noto_Serif_Tamil,
  Noto_Serif_Telugu,
} from 'next/font/google'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { ChatWidget } from '@/components/chat/chat-widget'
import { AnimationGovernor } from '@/components/animation-governor'
import { ImageWarmup } from '@/components/image-warmup'
import { PageToolsBoot } from '@/components/page-tools'
import { CursorGlow } from '@/components/cursor-glow'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { profile } from '@/lib/profile'

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
})

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
})

// Indian-language text needs fonts that have its letters. They load only when a page actually shows that script.
const notoSansDeva = Noto_Sans_Devanagari({ subsets: ['devanagari'], variable: '--font-noto-sans-deva', display: 'swap', preload: false })
const notoSansTamil = Noto_Sans_Tamil({ subsets: ['tamil'], variable: '--font-noto-sans-tamil', display: 'swap', preload: false })
const notoSansKannada = Noto_Sans_Kannada({ subsets: ['kannada'], variable: '--font-noto-sans-kannada', display: 'swap', preload: false })
const notoSansTelugu = Noto_Sans_Telugu({ subsets: ['telugu'], variable: '--font-noto-sans-telugu', display: 'swap', preload: false })
const notoSerifDeva = Noto_Serif_Devanagari({ subsets: ['devanagari'], variable: '--font-noto-serif-deva', display: 'swap', preload: false })
const notoSerifTamil = Noto_Serif_Tamil({ subsets: ['tamil'], variable: '--font-noto-serif-tamil', display: 'swap', preload: false })
const notoSerifKannada = Noto_Serif_Kannada({ subsets: ['kannada'], variable: '--font-noto-serif-kannada', display: 'swap', preload: false })
const notoSerifTelugu = Noto_Serif_Telugu({ subsets: ['telugu'], variable: '--font-noto-serif-telugu', display: 'swap', preload: false })

const scriptFonts = [notoSansDeva, notoSansTamil, notoSansKannada, notoSansTelugu, notoSerifDeva, notoSerifTamil, notoSerifKannada, notoSerifTelugu].map((f) => f.variable).join(' ')

const title = `${profile.name} - ${profile.role}`
const description =
  'Adisesh Rao is an AI engineer intern and final-year CSE (AI & ML) student at SRM. He builds agent platforms, retrieval, and test automation.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: title,
    template: `%s - ${profile.name}`,
  },
  description,
  applicationName: `${profile.fullName} - Portfolio`,
  authors: [{ name: profile.fullName }],
  other: { copyright: `© 2027 ${profile.fullName}. All rights reserved.` },
  creator: profile.fullName,
  keywords: [
    'AI engineer',
    'agentic workflows',
    'hybrid RAG',
    'LangGraph',
    'AI test automation',
    profile.fullName,
  ],
  generator: 'Next.js',
  openGraph: {
    type: 'website',
    title,
    description,
    siteName: `${profile.name} - Portfolio`,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary',
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon-light-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#121210',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark bg-background ${instrumentSans.variable} ${instrumentSerif.variable} ${scriptFonts}`}
    >
      <head>
        {/* Applies a saved text size before the first paint so the page does not jump. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var s=localStorage.getItem('pt-scale-v2');s=s===null?1:+s;var m=[0.75,0.875,1,1.125,1.25,1.5];if(!(s>=0&&s<6))s=1;document.documentElement.style.fontSize=m[s]*100+'%'}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <CursorGlow />
        <AnimationGovernor />
        <ImageWarmup />
        <PageToolsBoot />
        <SiteHeader />
        {children}
        <SiteFooter />
        <ChatWidget />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
