import type React from "react"
import { Inter, Space_Grotesk } from "next/font/google"

const body = Inter({ subsets: ["latin"], variable: "--chat-body" })
const display = Space_Grotesk({ subsets: ["latin"], variable: "--chat-display" })

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={`${body.variable} ${display.variable}`}>{children}</div>
}
