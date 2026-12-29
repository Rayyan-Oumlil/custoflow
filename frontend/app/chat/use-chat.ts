import { useCallback, useEffect, useRef, useState } from "react"
import { ApiError, apiClient } from "@/lib/api-client"
import {
  currentOrderId, isSaved, lastId, ownOrder, toMessages,
  type ChatMessage, type CustomerOrder, type HistoryEntry, type Outgoing,
} from "@/lib/chat"

export interface Conversation {
  session_id: string
  name?: string
  created_at?: string
  is_active?: boolean
}

interface Place { customerId: string | null; sessionId: string | null }

const POLL_MS = 3000
const ORDER_POLL_MS = 10_000
const STORAGE_KEY = "custoflow_chat"
const NOWHERE: Place = { customerId: null, sessionId: null }

const reason = (error: unknown): Outgoing["error"] => {
  if (!(error instanceof ApiError) || error.status !== 429) return "failed"
  return error.detail.startsWith("This demo") ? "aiLimit" : "tooFast"
}

export function useChat() {
  const [place, setPlace] = useState<Place | null>(null) // null until the browser's storage is read
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [saved, setSaved] = useState<ChatMessage[]>([])
  const [outgoing, setOutgoing] = useState<Outgoing | null>(null)
  const [order, setOrder] = useState<CustomerOrder | null>(null)
  const [loadError, setLoadError] = useState<"list" | "thread" | null>(null)
  const [online, setOnline] = useState(true)
  const [loading, setLoading] = useState(false)
  const activeSession = useRef<string | null>(null)
  const busy = useRef(false)
  const { customerId, sessionId } = place ?? NOWHERE

  const go = useCallback((next: Place) => {
    activeSession.current = next.sessionId
    setPlace(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    const next: Place = stored ? JSON.parse(stored) : NOWHERE
    activeSession.current = next.sessionId
    setLoading(Boolean(next.sessionId))
    setPlace(next)
  }, [])

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])

  useEffect(() => {
    if (!customerId) return
    let current = true
    apiClient.get<Conversation[]>(`/sessions/by-customer/${encodeURIComponent(customerId)}`)
      .then((list) => { if (current) setConversations(list) })
      .catch(() => { if (current) setLoadError("list") })
    return () => { current = false }
  }, [customerId])

  const loadThread = useCallback(async (id: string) => {
    const entries = await apiClient.get<HistoryEntry[]>(`/history/customer?session_id=${encodeURIComponent(id)}`)
    // The customer may have switched conversations while this was in flight
    if (activeSession.current === id) {
      setSaved(toMessages(entries))
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!sessionId) return
    const refresh = () => {
      if (document.hidden) return
      loadThread(sessionId)
        .then(() => setLoadError((error) => (error === "thread" ? null : error)))
        .catch(() => setLoadError("thread"))
    }
    refresh()
    const poll = setInterval(refresh, POLL_MS)
    return () => clearInterval(poll)
  }, [sessionId, loadThread])

  const orderId = currentOrderId(saved)

  useEffect(() => { setOrder(null) }, [orderId, customerId])

  useEffect(() => {
    if (!orderId || !customerId) return
    let current = true
    const load = () => apiClient.get<{ order: CustomerOrder }>(`/orders/${orderId}`)
      .then((data) => { if (current) setOrder(ownOrder(data.order, customerId)) })
      .catch(() => { if (current) setOrder(null) }) // the number was not one of this customer's orders
    load()
    // Staff can approve a return while the customer watches
    const poll = setInterval(() => { if (!document.hidden) load() }, ORDER_POLL_MS)
    return () => { current = false; clearInterval(poll) }
  }, [orderId, customerId, saved.length])

  const open = (id: string | null) => {
    if (id === sessionId) return
    setSaved([])
    setOutgoing(null)
    setLoading(Boolean(id))
    go({ customerId, sessionId: id })
  }

  const createConversation = async (name: string): Promise<string> => {
    const { session_id } = await apiClient.post<{ session_id: string }>(
      "/sessions/create", { user_id: `user_${customerId}`, customer_id: customerId, name })
    setConversations((list) => [{ session_id, name, created_at: new Date().toISOString() }, ...list])
    go({ customerId, sessionId: session_id })
    return session_id
  }

  const send = (text: string, photo?: string): boolean => {
    const message = text.trim()
    if (!message || busy.current) return false
    deliver({ text: message, photo, after: lastId(saved) })
    return true
  }

  const deliver = async (next: Outgoing) => {
    busy.current = true
    setOutgoing({ ...next, error: undefined })
    let id = sessionId
    try {
      id = id ?? await createConversation(next.text.slice(0, 60))
      await apiClient.post("/chat", { user_id: `user_${customerId}`, session_id: id, message: next.text, photo: next.photo, customer_id: customerId })
      await loadThread(id)
      if (activeSession.current === id) setOutgoing(null)
    } catch (error: unknown) {
      if (activeSession.current === id) setOutgoing({ ...next, error: reason(error) })
    } finally {
      busy.current = false
    }
  }

  const retry = () => { if (outgoing && !busy.current) deliver(outgoing) }

  const signIn = (id: string) => go({ customerId: id, sessionId: null })

  const signOut = () => {
    setSaved([])
    setOutgoing(null)
    setConversations([])
    go(NOWHERE)
  }

  const messages: ChatMessage[] = outgoing && !isSaved(outgoing, saved)
    ? [...saved, { id: "outgoing", role: "user", content: outgoing.text, human: false, photo: outgoing.photo }]
    : saved
  const sending = outgoing && !outgoing.error ? outgoing.text : null
  const last = messages.at(-1)
  const personHere = saved.some((message) => message.human)

  return {
    ready: place !== null, customerId, sessionId, conversations, messages, order, sending, loading, loadError, online,
    failed: outgoing?.error ?? null,
    rateable: !outgoing && Boolean(sessionId) && last?.role === "assistant",
    waiting: !outgoing && personHere && last?.role === "user",
    handedOver: !outgoing && last?.agent === "escalation_agent",
    closed: conversations.find((c) => c.session_id === sessionId)?.is_active === false,
    signIn, signOut, open, send, retry,
  }
}
