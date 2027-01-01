import type { Metadata } from "next"
import { Inter, Space_Grotesk } from "next/font/google"
import { LanguageProvider } from "@/components/language"
import { SiteAnalytics } from "@/components/site-analytics"
import { MESSAGES } from "@/lib/i18n"
import { serverLang } from "@/lib/server-lang"
import "./globals.css"

const body = Inter({ subsets: ["latin"], variable: "--chat-body" })
const display = Space_Grotesk({ subsets: ["latin"], variable: "--chat-display" })

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = MESSAGES[await serverLang()]
  return { title, description, icons: "/icon.svg" }
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await serverLang()
  return (
    <html lang={lang} className={`${body.variable} ${display.variable}`}>
      <body>
        <LanguageProvider lang={lang}>{children}</LanguageProvider>
        {process.env.VERCEL && <SiteAnalytics />}
      </body>
    </html>
  )
}
