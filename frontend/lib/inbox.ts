import { asUtc } from "./chat.ts"

export interface InboxTicket {
  ticket_id: string
  customer_id?: string
  user_id?: string
  session_id?: string
  issue: string
  priority: string
  status: string
  created_at: string
}

export type QueueTab = "open" | "resolved"

const RANK: Record<string, number> = { urgent: 3, high: 2, normal: 1, low: 0 }
const DONE = new Set(["resolved", "closed"])

export const isDone = (status: string): boolean => DONE.has(status)

export function queueFor(tickets: InboxTicket[], tab: QueueTab): InboxTicket[] {
  return tickets
    .filter((ticket) => isDone(ticket.status) === (tab === "resolved"))
    .sort((a, b) => (RANK[b.priority] ?? 0) - (RANK[a.priority] ?? 0) || b.created_at.localeCompare(a.created_at))
}

export interface AgeUnits { now: string; minutes: string; hours: string; days: string }

export function age(createdAt: string, now: number, units: AgeUnits): string {
  const minutes = Math.floor((now - Date.parse(asUtc(createdAt))) / 60_000)
  if (!(minutes >= 1)) return units.now
  if (minutes < 60) return `${minutes} ${units.minutes}`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} ${units.hours}`
  return `${Math.floor(minutes / 1440)} ${units.days}`
}

export function countBy(values: string[]): [string, number][] {
  const counts = values.reduce<Record<string, number>>((all, value) => ({ ...all, [value]: (all[value] ?? 0) + 1 }), {})
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}
