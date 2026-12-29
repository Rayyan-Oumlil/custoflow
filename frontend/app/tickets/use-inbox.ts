import { useCallback, useEffect, useRef, useState } from "react"
import { apiClient } from "@/lib/api-client"
import { findOrderId, localMessage, ownOrder, toMessages, type ChatMessage, type CustomerOrder, type HistoryEntry } from "@/lib/chat"
import { isRefusal, withStatuses, type InboxTicket } from "@/lib/inbox"

const QUEUE_POLL_MS = 15_000
const THREAD_POLL_MS = 3000

export function useInbox() {
  const [tickets, setTickets] = useState<InboxTicket[] | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [order, setOrder] = useState<CustomerOrder | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [demo, setDemo] = useState(false)
  const [localStatuses, setLocalStatuses] = useState<Record<string, string>>({})
  const [localReplies, setLocalReplies] = useState<Record<string, ChatMessage[]>>({})
  const activeId = useRef<string | null>(null)

  const loadQueue = useCallback(async () => {
    try {
      const data = await apiClient.get<{ tickets: InboxTicket[] }>("/tickets", { retries: 0 })
      setTickets(data.tickets)
      setLoadError(null)
    } catch {
      setLoadError("We couldn't load the requests. Retrying…")
    }
    // Names only come from session titles ("Liam Gagnon · …"); the ID is shown without them
    apiClient.get<{ customer_id?: string; name?: string }[]>("/sessions/all/active", { retries: 0 })
      .then((sessions) => setNames((known) => ({
        ...known,
        ...Object.fromEntries(sessions
          .filter((s) => s.customer_id && s.name?.includes(" · "))
          .map((s) => [s.customer_id as string, (s.name as string).split(" · ")[0]])),
      })))
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadQueue()
    const poll = setInterval(loadQueue, QUEUE_POLL_MS)
    return () => clearInterval(poll)
  }, [loadQueue])

  const shown = tickets && withStatuses(tickets, localStatuses)
  const selected = shown?.find((ticket) => ticket.ticket_id === selectedId) ?? null
  const userId = selected?.user_id
  const sessionId = selected?.session_id

  const loadThread = useCallback(async () => {
    if (!userId || !sessionId) return
    const id = activeId.current
    try {
      const entries = await apiClient.get<HistoryEntry[]>(
        `/history/${encodeURIComponent(userId)}?session_id=${encodeURIComponent(sessionId)}`, { retries: 0 })
      if (activeId.current === id) setMessages(toMessages(entries))
    } catch {
      if (activeId.current === id) setLoadError("We couldn't load this conversation. Retrying…")
    }
  }, [userId, sessionId])

  useEffect(() => {
    loadThread()
    const poll = setInterval(loadThread, THREAD_POLL_MS)
    return () => clearInterval(poll)
  }, [loadThread])

  const orderId = selected
    ? findOrderId(selected.issue) ?? findOrderId(messages?.map((m) => m.content).join("\n") ?? "")
    : null
  const customerId = selected?.customer_id

  useEffect(() => {
    setOrder(null)
    if (!orderId || !customerId) return
    let current = true
    apiClient.get<{ order: CustomerOrder }>(`/orders/${orderId}`, { retries: 0 })
      .then((data) => { if (current) setOrder(ownOrder(data.order, customerId)) })
      .catch(() => {})
    return () => { current = false }
  }, [orderId, customerId])

  useEffect(() => {
    setSummary(null)
    if (!selectedId) return
    let current = true
    apiClient.get<{ summary: string | null }>(`/tickets/${selectedId}/summary`, { retries: 0 })
      .then((data) => { if (current) setSummary(data.summary) })
      .catch(() => {})
    return () => { current = false }
  }, [selectedId])

  const select = (id: string | null) => {
    if (id === selectedId) return
    activeId.current = id
    setMessages(null)
    setActionError(null)
    setSelectedId(id)
  }

  // A public visitor's change is refused by the server, so it is kept on their screen only
  const save = async (action: () => Promise<unknown>, keepLocally: () => void) => {
    setSaving(true)
    setActionError(null)
    try {
      await action()
      await Promise.all([loadQueue(), loadThread()])
      return true
    } catch (error: unknown) {
      if (isRefusal(error)) {
        keepLocally()
        setDemo(true)
        return true
      }
      setActionError("That didn't save. Try again.")
      return false
    } finally {
      setSaving(false)
    }
  }

  const reply = async (text: string) => {
    const id = selectedId
    if (!id) return false
    return save(
      () => apiClient.post(`/tickets/${id}/message`, { message: text }),
      () => setLocalReplies((all) => ({ ...all, [id]: [...(all[id] ?? []), { ...localMessage("assistant", text), human: true }] })))
  }

  const setStatus = async (status: "resolved" | "open") => {
    const id = selectedId
    if (!id) return false
    return save(
      () => apiClient.put(`/tickets/${id}/status`, { status }),
      () => setLocalStatuses((all) => ({ ...all, [id]: status })))
  }

  const thread = messages && [...messages, ...(localReplies[selectedId ?? ""] ?? [])]

  return { tickets: shown, names, selected, messages: thread, order, summary, loadError, actionError, demo, saving, select, reply, setStatus }
}
