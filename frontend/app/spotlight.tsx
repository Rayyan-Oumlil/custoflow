"use client"

import type { PointerEvent, ReactNode } from "react"

// Lets the background glow follow the pointer through two CSS variables
export function Spotlight({ className, children }: { className: string; children: ReactNode }) {
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--x", `${event.clientX - box.left}px`)
    event.currentTarget.style.setProperty("--y", `${event.clientY - box.top}px`)
  }
  return <div className={className} onPointerMove={follow}>{children}</div>
}
