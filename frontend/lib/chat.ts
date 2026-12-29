export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  human: boolean
  agent?: string
  photo?: string
}

export interface Refund {
  refund_id: string
  order_id: string
  customer_id: string
  amount: number
  reason?: string
  status: "pending" | "approved" | "processed" | "rejected"
  created_at: string
}

export interface CustomerOrder {
  order_id: string
  customer_id?: string
  status: string
  total?: number
  items?: { name: string; quantity: number; price: number }[]
  tracking_number?: string
  estimated_delivery?: string
  refund?: Refund
}

export interface HistoryEntry {
  id?: number | string
  role: "user" | "assistant"
  content: string
  metadata?: { agent?: string; agent_used?: string; is_human_agent?: boolean; photo?: string }
}

/** A message on its way: the ID of the last saved message tells it apart from an older identical one. */
export interface Outgoing { text: string; photo?: string; after: number; error?: "tooFast" | "aiLimit" | "failed" }

const REFUND_STEPS = { pending: 0, approved: 1, processed: 2, rejected: null } as const
export const refundStep = (status: Refund["status"]): number | null => REFUND_STEPS[status]

const STEPS: Record<string, number> = { processing: 0, shipped: 1, delivering: 2, delivery_soon: 2, delivered: 3 }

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
    const agent = entry.metadata?.agent_used || entry.metadata?.agent
    return {
      id: String(entry.id ?? index),
      role: entry.role,
      content: entry.content,
      human: Boolean(entry.metadata?.is_human_agent) || agent === "human_agent",
      agent,
      photo: entry.metadata?.photo && `/backend/attachments/${entry.metadata.photo}`,
    }
  })
}

export const lastId = (saved: ChatMessage[]): number => Number(saved.at(-1)?.id ?? 0)

const normalize = (text: string) => text.trim().replace(/\s+/g, " ")

/** The server saves a message before the AI answers, so it can appear in the history while still on its way. */
export function isSaved(outgoing: Outgoing, saved: ChatMessage[]): boolean {
  return saved.some((message) =>
    message.role === "user" && Number(message.id) > outgoing.after && normalize(message.content) === normalize(outgoing.text))
}

/** The topic of a conversation, or null when it was never named. */
export function conversationTopic(name: string | undefined): string | null {
  return name && !/^session[\s_-]/i.test(name) ? name.split(" · ").pop() as string : null
}
