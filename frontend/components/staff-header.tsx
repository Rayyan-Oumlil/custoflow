"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LanguageToggle, useLanguage } from "./language"
import styles from "./staff-header.module.css"

export function StaffHeader() {
  const pathname = usePathname()
  const { nav } = useLanguage().t
  const pages = [
    { label: nav.inbox, href: "/tickets" },
    { label: nav.orders, href: "/orders" },
    { label: nav.dashboard, href: "/overview" },
  ]
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label={nav.home}>
        <span aria-hidden="true">C</span>
        <strong>CustoFlow</strong>
      </Link>
      <nav aria-label={nav.label}>
        {pages.map((item) => (
          <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>{item.label}</Link>
        ))}
      </nav>
      <LanguageToggle className={styles.lang} />
      <Link href="/chat" className={styles.chat}>{nav.chat}</Link>
    </header>
  )
}
