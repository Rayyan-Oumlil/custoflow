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

export function age(createdAt: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(asUtc(createdAt))) / 60_000)
  if (!(minutes >= 1)) return "now"
  if (minutes < 60) return `${minutes} min`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h`
  return `${Math.floor(minutes / 1440)} d`
}

export function isRefusal(error: unknown): boolean {
  return error instanceof Error && /API error \((401|403)\)/.test(error.message)
}

export function withStatuses(tickets: InboxTicket[], statuses: Record<string, string>): InboxTicket[] {
  return tickets.map((ticket) => (statuses[ticket.ticket_id] ? { ...ticket, status: statuses[ticket.ticket_id] } : ticket))
}

// Customer names only exist in session titles ("Liam Gagnon · …")
export function namesFromSessions(sessions: { customer_id?: string; name?: string }[]): Record<string, string> {
  return Object.fromEntries(sessions
    .filter((session) => session.customer_id && session.name?.includes(" · "))
    .map((session) => [session.customer_id as string, (session.name as string).split(" · ")[0]]))
}

export function countBy(values: string[]): [string, number][] {
  const counts = values.reduce<Record<string, number>>((all, value) => ({ ...all, [value]: (all[value] ?? 0) + 1 }), {})
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}
