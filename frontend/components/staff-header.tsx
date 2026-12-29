"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import styles from "./staff-header.module.css"

const NAV = [
  { label: "Inbox", href: "/tickets" },
  { label: "Orders", href: "/orders" },
  { label: "Dashboard", href: "/overview" },
]

export function StaffHeader() {
  const pathname = usePathname()
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="CustoFlow home">
        <span aria-hidden="true">C</span>
        <strong>CustoFlow</strong>
      </Link>
      <nav aria-label="Staff pages">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>{item.label}</Link>
        ))}
      </nav>
      <Link href="/chat" className={styles.chat}>Customer chat</Link>
    </header>
  )
}
