import { useCallback, useEffect, useRef, useState } from "react"
import { apiClient } from "@/lib/api-client"
import { useStore } from "@/lib/store"
import {
  currentOrderId, localMessage, mergeMessages, ownOrder, toMessages,
  type ChatMessage, type CustomerOrder, type HistoryEntry,
} from "@/lib/chat"

export interface Conversation {
  session_id: string
  name?: string
  created_at?: string
  is_active?: boolean
}

interface ChatReply { response?: string; agent_used?: string }

const POLL_MS = 3000

export function useChat() {
  const { userId, customerId, sessionId, setSessionId, setCustomerId, initFromStorage, logout } = useStore()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [order, setOrder] = useState<CustomerOrder | null>(null)
  const [sending, setSending] = useState<string | null>(null)
  const [failed, setFailed] = useState<Record<string, string>>({})
  const [loadError, setLoadError] = useState<string | null>(null)
  const [online, setOnline] = useState(true)
  const activeSession = useRef<string | null>(null)
  const busy = useRef(false)

  useEffect(() => { initFromStorage() }, [initFromStorage])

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
    apiClient.get<Conversation[]>(`/sessions/by-customer/${encodeURIComponent(customerId)}`)
      .then((list) => { setConversations(list); setLoadError(null) })
      .catch(() => setLoadError("We couldn't load your past conversations."))
  }, [customerId])

  const fetchHistory = useCallback(async () => {
    if (!userId || !sessionId || busy.current) return
    try {
      const entries = await apiClient.get<HistoryEntry[]>(
        `/history/${encodeURIComponent(userId)}?session_id=${encodeURIComponent(sessionId)}`, { retries: 0 })
      // The customer may have switched conversations while this was in flight
      if (activeSession.current !== sessionId) return
      setMessages((current) => mergeMessages(current, toMessages(entries)))
      setLoadError(null)
    } catch {
      setLoadError("We couldn't load this conversation. Retrying…")
    }
  }, [userId, sessionId])

  useEffect(() => {
    activeSession.current = sessionId
    fetchHistory()
    const poll = setInterval(fetchHistory, POLL_MS)
    return () => clearInterval(poll)
  }, [sessionId, fetchHistory])

  const orderId = currentOrderId(messages)

  useEffect(() => {
    setOrder(null)
    if (!orderId || !customerId) return
    let current = true
    apiClient.get<{ order: CustomerOrder }>(`/orders/${orderId}`, { retries: 0 })
      .then((data) => { if (current) setOrder(ownOrder(data.order, customerId)) })
      .catch(() => { if (current) setOrder(null) })
    return () => { current = false }
  }, [orderId, customerId])

  const open = (id: string | null) => {
    if (id === sessionId) return
    activeSession.current = id
    setMessages([])
    setFailed({})
    setSessionId(id)
  }

  const createConversation = async (): Promise<string> => {
    const data = await apiClient.post<{ session_id: string }>("/sessions/create", { user_id: userId, customer_id: customerId })
    activeSession.current = data.session_id
    setConversations((list) => [{ session_id: data.session_id, created_at: new Date().toISOString() }, ...list])
    setSessionId(data.session_id)
    return data.session_id
  }

  const deliver = async (message: ChatMessage) => {
    busy.current = true
    setSending(message.content)
    setFailed(({ [message.id]: _removed, ...rest }) => rest)
    try {
      const sid = sessionId || await createConversation()
      const reply = await apiClient.post<ChatReply>(
        "/chat", { user_id: userId, session_id: sid, message: message.content, customer_id: customerId }, { retries: 0 })
      if (activeSession.current !== sid) return
      if (!reply.response) throw new Error("empty reply")
      setMessages((current) => [...current, localMessage("assistant", reply.response as string)])
    } catch (error: unknown) {
      const tooFast = error instanceof Error && error.message.includes("429")
      setFailed((current) => ({
        ...current,
        [message.id]: tooFast ? "Too many messages. Wait a moment." : "Not sent.",
      }))
    } finally {
      busy.current = false
      setSending(null)
    }
  }

  const send = (text: string) => {
    if (!text.trim() || busy.current) return false
    const message = localMessage("user", text.trim())
    setMessages((current) => [...current, message])
    deliver(message)
    return true
  }

  const retry = (message: ChatMessage) => { if (!busy.current) deliver(message) }

  const signOut = () => {
    open(null)
    setConversations([])
    logout()
  }

  const closed = conversations.find((c) => c.session_id === sessionId)?.is_active === false

  return {
    customerId, sessionId, conversations, messages, order, sending, failed, loadError, online, closed,
    signIn: setCustomerId, signOut, open, send, retry,
  }
}
