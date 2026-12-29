export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: string
  human: boolean
}

export interface CustomerOrder {
  order_id: string
  customer_id?: string
  status: string
  total?: number
  items?: { name: string; quantity: number; price: number }[]
  tracking_number?: string
  estimated_delivery?: string
}

export interface HistoryEntry {
  id?: string
  role: "user" | "assistant"
  content: string
  timestamp?: string
  created_at?: string
  agent_used?: string
  metadata?: { agent?: string; agent_used?: string; is_human_agent?: boolean }
}

export const TIMELINE = ["Ordered", "Shipped", "On its way", "Delivered"] as const

const STEPS: Record<string, number> = { processing: 0, shipped: 1, delivering: 2, delivered: 3 }
const SAME_MESSAGE_WINDOW_MS = 30_000
const LOCAL_PREFIX = "local_"

export function findOrderId(text: string): string | null {
  return text.match(/(?<![\w$.,])\d{5}(?![\w]|[.,]\d)/)?.[0] ?? null
}

export function currentOrderId(messages: Pick<ChatMessage, "content">[]): string | null {
  for (let index = messages.length - 1; index >= 0; index--) {
    const id = findOrderId(messages[index].content)
    if (id) return id
  }
  return null
}

export function ownOrder(order: CustomerOrder, customerId: string): CustomerOrder | null {
  return order.customer_id?.toLowerCase() === customerId.toLowerCase() ? order : null
}

export function timelineStep(status: string): number | null {
  return STEPS[status] ?? null
}

// The API stores UTC but omits the zone, which browsers would read as local time
export const asUtc = (value: string) => (/T[\d:.]+$/.test(value) ? `${value}Z` : value)

export function toMessages(entries: HistoryEntry[]): ChatMessage[] {
  return entries.map((entry, index) => {
    const timestamp = asUtc(entry.timestamp || entry.created_at || "")
    const agent = entry.metadata?.agent_used || entry.metadata?.agent || entry.agent_used
    return {
      id: entry.id || `server_${timestamp}_${index}`,
      role: entry.role,
      content: entry.content,
      timestamp,
      human: Boolean(entry.metadata?.is_human_agent) || agent === "human_agent",
    }
  })
}

export function localMessage(role: ChatMessage["role"], content: string): ChatMessage {
  const now = Date.now()
  return { id: `${LOCAL_PREFIX}${role}_${now}`, role, content, timestamp: new Date(now).toISOString(), human: false }
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ")

// Server history wins; local messages stay only until the server has saved them
export function mergeMessages(current: ChatMessage[], server: ChatMessage[]): ChatMessage[] {
  const unmatched = [...server]
  const pending = current.filter((message) => {
    if (!message.id.startsWith(LOCAL_PREFIX)) return false
    const match = unmatched.findIndex((saved) =>
      saved.role === message.role &&
      normalize(saved.content) === normalize(message.content) &&
      Math.abs(Date.parse(saved.timestamp) - Date.parse(message.timestamp)) < SAME_MESSAGE_WINDOW_MS)
    if (match === -1) return true
    unmatched.splice(match, 1)
    return false
  })
  return [...server, ...pending].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
}

export function shortDate(value: string): string {
  // A bare date is parsed as UTC midnight, which shows as the day before in the Americas
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function conversationTitle(name: string | undefined, createdAt: string | undefined): string {
  if (name && !/^session[\s_-]/i.test(name)) return name.split(" · ").pop() as string
  return createdAt ? `Chat on ${shortDate(createdAt)}` : "Conversation"
}
