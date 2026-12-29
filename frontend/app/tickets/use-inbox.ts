import { useCallback, useEffect, useRef, useState } from "react"
import { apiClient } from "@/lib/api-client"
import { findOrderId, ownOrder, toMessages, type ChatMessage, type CustomerOrder, type HistoryEntry } from "@/lib/chat"
import type { InboxTicket } from "@/lib/inbox"

const QUEUE_POLL_MS = 10_000
const THREAD_POLL_MS = 3000
const PARAM = "request"

export function useInbox() {
  const [tickets, setTickets] = useState<InboxTicket[] | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [order, setOrder] = useState<CustomerOrder | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  const [queueFailed, setQueueFailed] = useState(false)
  const [threadFailed, setThreadFailed] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [draftFailed, setDraftFailed] = useState(false)
  const activeId = useRef<string | null>(null)

  const loadQueue = useCallback(async () => {
    try {
      const data = await apiClient.get<{ tickets: InboxTicket[] }>("/tickets")
      setTickets(data.tickets)
      setQueueFailed(false)
    } catch {
      setQueueFailed(true)
    }
  }, [])

  useEffect(() => {
    loadQueue()
    const poll = setInterval(() => { if (!document.hidden) loadQueue() }, QUEUE_POLL_MS)
    return () => clearInterval(poll)
  }, [loadQueue])

  const show = (id: string | null) => {
    activeId.current = id
    setMessages(null)
    setSaveFailed(false)
    setThreadFailed(false)
    setDraftFailed(false)
    setSelectedId(id)
  }

  // The open request is in the address, so a reload or a link from the dashboard lands on it
  useEffect(() => { show(new URLSearchParams(window.location.search).get(PARAM)) }, [])

  const select = (id: string | null) => {
    if (id === selectedId) return
    window.history.replaceState(null, "", id ? `?${PARAM}=${id}` : window.location.pathname)
    show(id)
  }

  const selected = tickets?.find((ticket) => ticket.ticket_id === selectedId) ?? null
  const sessionId = selected?.session_id

  const loadThread = useCallback(async () => {
    if (!sessionId) return
    const id = activeId.current
    try {
      const entries = await apiClient.get<HistoryEntry[]>(`/history/staff?session_id=${encodeURIComponent(sessionId)}`)
      if (activeId.current !== id) return
      setMessages(toMessages(entries))
      setThreadFailed(false)
    } catch {
      if (activeId.current === id) setThreadFailed(true)
    }
  }, [sessionId])

  useEffect(() => {
    loadThread()
    const poll = setInterval(() => { if (!document.hidden) loadThread() }, THREAD_POLL_MS)
    return () => clearInterval(poll)
  }, [loadThread])

  const orderId = selected
    ? findOrderId(selected.issue) ?? findOrderId(messages?.map((m) => m.content).join("\n") ?? "")
    : null
  const customerId = selected?.customer_id

  const loadOrder = useCallback(async () => {
    if (!orderId || !customerId) return
    const id = activeId.current
    const data = await apiClient.get<{ order: CustomerOrder }>(`/orders/${orderId}`).catch(() => null) // the number was not an order
    if (data && activeId.current === id) setOrder(ownOrder(data.order, customerId))
  }, [orderId, customerId])

  useEffect(() => {
    setOrder(null)
    loadOrder()
  }, [loadOrder])

  // The summary is written by the AI a few seconds after the request opens
  useEffect(() => {
    setSummary(null)
    if (!selectedId) return
    let current = true
    const load = () => apiClient.get<{ summary: string | null }>(`/tickets/${selectedId}/summary`)
      .then((data) => {
        if (!current || !data.summary) return
        setSummary(data.summary)
        clearInterval(poll)
      })
      .catch(() => {}) // optional: the conversation itself is on screen
    const poll = setInterval(load, QUEUE_POLL_MS)
    load()
    return () => { current = false; clearInterval(poll) }
  }, [selectedId])

  const save = async (action: () => Promise<unknown>) => {
    setSaving(true)
    setSaveFailed(false)
    try {
      await action()
      await Promise.all([loadQueue(), loadThread()])
      return true
    } catch {
      setSaveFailed(true)
      return false
    } finally {
      setSaving(false)
    }
  }

  /** The assistant's suggestion, or null when it could not write one or staff moved to another request. */
  const draft = async (): Promise<string | null> => {
    const id = selectedId
    setDrafting(true)
    setDraftFailed(false)
    try {
      const data = await apiClient.post<{ draft: string }>(`/tickets/${id}/draft`, {})
      return activeId.current === id ? data.draft : null
    } catch {
      if (activeId.current === id) setDraftFailed(true)
      return null
    } finally {
      setDrafting(false)
    }
  }

  const reply = (text: string) => save(() => apiClient.post(`/tickets/${selectedId}/message`, { message: text }))
  const setStatus = (status: "resolved" | "open") => save(() => apiClient.put(`/tickets/${selectedId}/status`, { status }))

  return {
    tickets, selected, messages, order, summary, queueFailed, threadFailed, saveFailed, saving, drafting, draftFailed,
    select, reply, setStatus, draft, loadOrder }
}
