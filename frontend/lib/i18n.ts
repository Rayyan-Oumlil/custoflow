// Every sentence of the interface, in both languages. `fr` must have the same shape as `en`.
export type Lang = "en" | "fr"
export const LANG_COOKIE = "cf_lang"

export const isLang = (value: unknown): value is Lang => value === "en" || value === "fr"

/** The first of our two languages in an Accept-Language header, English if neither is there. */
export function preferredLang(acceptLanguage: string | null): Lang {
  const codes = (acceptLanguage ?? "").split(",").map((part) => part.trim().slice(0, 2).toLowerCase())
  return codes.find(isLang) ?? "en"
}

const en = {
  title: "CustoFlow · AI customer support",
  description: "AI support that answers customers, looks up their orders, and hands over to a person.",
  nav: { label: "Staff pages", inbox: "Inbox", orders: "Orders", dashboard: "Dashboard", chat: "Customer chat", home: "CustoFlow home" },
  otherLang: "Français",
  landing: {
    heroA: "Support that", heroB: "flows.",
    intro: "One message in. The right agent answers, checks the order, and calls a person when it should.",
    tryIt: "Try it as a customer →", staff: "See what staff see",
    flowLabel: "How a message is handled",
    flow: {
      customer: ["Maya, just now", "Where are my headphones??"],
      router: ["Orchestrator", "That's an order question."],
      order: ["Order agent · #48213", "On its way.", "Sony WH-1000XM5"],
      sentiment: ["Sentiment agent", "Sounds worried. Keep an eye on it."],
      escalation: ["Escalation", "Opens a ticket."],
      team: ["Your team", "Jumps in with the whole story."],
    },
    questions: ["Where's my order?", "I was charged twice", "Can I return this?", "Change my address", "Get me a human"],
    customerTitle: "For the customer: an answer.", customerText: "Type like you'd text a friend.",
    customerAsk: "Can I still change the address?", customerReply: "Yes. It hasn't shipped yet.",
    teamTitle: "For the team: no digging.", teamText: "Urgent first, with the order attached.",
    teamA: "Monitor still not here", teamB: "New delivery address",
    endA: "Go on.", endB: "Complain.", open: "Open the chat →", note: "A live demo with made-up customers. No sign-up.",
  },
  status: {
    processing: "Being prepared", shipped: "Shipped", delivering: "On its way", delivery_soon: "Arriving soon",
    delivered: "Delivered", cancelled: "Cancelled", open: "Open", in_progress: "In progress", resolved: "Resolved", closed: "Resolved",
  } as Record<string, string>,
  priority: { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" } as Record<string, string>,
  chat: {
    offline: "Offline", signedInAs: "Signed in as", ready: "Here to help", chats: "Chats", switch: "Switch customer", staffView: "Staff view",
    history: "Your conversations", newChat: "New conversation", closedTag: "Closed", untitled: "Conversation", chatOn: "Chat on",
    offlineBanner: "You are offline. Reconnect to send messages.",
    listError: "We couldn't load your past conversations.", threadError: "We couldn't load this conversation. Retrying…",
    messages: "Messages", personJoined: "A person joined", team: "Support team",
    working: ["Working on it…", "Looking into your account…", "Still on it. Detailed answers take up to a minute."],
    checking: "Checking order",
    waiting: "Your message was added. A person from the team will answer here.",
    staffHint: "This is a demo, so you are the team too.", staffLink: "Answer from the staff inbox →",
    failed: "No answer came back.", tooFast: "Too many messages. Wait a moment.",
    aiLimit: "The demo used up its AI for now. Try again in a few hours. Orders and the staff view still work.",
    retry: "Retry", closed: "This conversation is closed.", startNew: "Start a new one",
    message: "Message", placeholder: "Ask anything", send: "Send message",
    arrives: "Arrives", yourOrder: "Your order", order: "Order", tracking: "Tracking",
    timeline: ["Ordered", "Shipped", "On its way", "Delivered"],
    startA: "Hey,", startB: "what's up?",
    tiles: [
      { label: "Track my order", hint: "See where it is", text: "Where is my order?" },
      { label: "Start a return", hint: "Tell us what's wrong", text: "I'd like to start a return." },
      { label: "Change address", hint: "Before it ships", text: "I need to change my delivery address." },
      { label: "Talk to a person", hint: "We'll pass it to the team", text: "I'd like to talk to a person." },
    ],
    gateA: "Hi there.", gateB: "Who's this?", gateText: "Pick a customer to try the chat as them.",
  },
  demo: {
    note: "Everything you do here stays in your own copy of the demo.",
    reset: "Start over", confirm: "Erase your chats and changes, and start with a fresh demo?", failed: "The reset didn't work. Try again.",
  },
  inbox: {
    title: "Inbox", requests: "Requests", open: "Open", resolved: "Resolved", loading: "Loading requests",
    nothing: "Nothing waiting.", noneResolved: "No resolved requests yet.",
    pick: "Pick a request", empty: "Nothing waiting",
    hint: "The assistant handles the other chats. Requests that need a person show up here.",
    loadError: "We couldn't load the requests. Retrying…", threadError: "We couldn't load this conversation. Retrying…",
    saveError: "That didn't save. Try again.",
    back: "Back", details: "Details", close: "Close", reopen: "Reopen", resolve: "Resolve", conversation: "Conversation",
    loadingThread: "Loading conversation…", noMessages: "No messages in this conversation.",
    team: "Support team", assistant: "Assistant", replyTo: "Reply to", placeholder: "Write a reply", send: "Send",
    caseDetails: "Case details", summary: "Summary", request: "Request", priority: "Priority", status: "Status",
    order: "Order", total: "Total", tracking: "Tracking", arrives: "Expected", customer: "Customer", name: "Name", other: "Other requests",
    guest: "Guest", now: "now", minutes: "min", hours: "h", days: "d",
  },
  orders: {
    title: "Orders", intro: "The orders the assistant can look up in the chat.", all: "All",
    error: "We couldn't load the orders. Refresh to try again.", loading: "Loading…",
  },
  dashboard: {
    title: "Dashboard", intro: "How support is doing right now, using made-up customers and orders.",
    error: "We couldn't load the numbers. Refresh to try again.", loading: "Loading…",
    messages: "Messages handled", open: "Open requests", resolved: "Resolved requests", replyTime: "Average reply time",
    perDay: "Questions per day, last 7 days", byStatus: "Orders by status", byPriority: "Open requests by priority",
    waiting: "Waiting for a person", nothing: "Nothing waiting.",
  },
}

export type Messages = typeof en

const fr: Messages = {
  title: "CustoFlow · Service client par IA",
  description: "Un service client par IA qui répond, vérifie les commandes et passe la main à une personne.",
  nav: { label: "Pages de l'équipe", inbox: "Demandes", orders: "Commandes", dashboard: "Tableau de bord", chat: "Chat client", home: "Accueil CustoFlow" },
  otherLang: "English",
  landing: {
    heroA: "Un support", heroB: "fluide.",
    intro: "Un message arrive. Le bon agent répond, vérifie la commande et appelle une personne quand il le faut.",
    tryIt: "Essayer comme client →", staff: "Voir le côté équipe",
    flowLabel: "Le parcours d'un message",
    flow: {
      customer: ["Maya, à l'instant", "Où est mon casque ??"],
      router: ["Orchestrateur", "C'est une question de commande."],
      order: ["Agent commandes · 48213", "En route.", "Sony WH-1000XM5"],
      sentiment: ["Agent sentiment", "Semble inquiète. À surveiller."],
      escalation: ["Escalade", "Ouvre une demande."],
      team: ["Votre équipe", "Prend le relais avec tout l'historique."],
    },
    questions: ["Où est ma commande ?", "J'ai été facturé deux fois", "Je peux le retourner ?", "Changer mon adresse", "Je veux un humain"],
    customerTitle: "Pour le client : une réponse.", customerText: "On écrit comme à un ami.",
    customerAsk: "Je peux encore changer l'adresse ?", customerReply: "Oui. Le colis n'est pas parti.",
    teamTitle: "Pour l'équipe : rien à chercher.", teamText: "L'urgent d'abord, avec la commande jointe.",
    teamA: "L'écran n'est toujours pas là", teamB: "Nouvelle adresse de livraison",
    endA: "Allez-y.", endB: "Plaignez-vous.", open: "Ouvrir le chat →", note: "Une démo en ligne avec des clients inventés. Sans inscription.",
  },
  status: {
    processing: "En préparation", shipped: "Expédiée", delivering: "En route", delivery_soon: "Arrive bientôt",
    delivered: "Livrée", cancelled: "Annulée", open: "Ouverte", in_progress: "En cours", resolved: "Résolue", closed: "Résolue",
  },
  priority: { urgent: "Urgente", high: "Haute", normal: "Normale", low: "Basse" },
  chat: {
    offline: "Hors ligne", signedInAs: "Connecté :", ready: "À votre écoute", chats: "Chats", switch: "Changer de client", staffView: "Côté équipe",
    history: "Vos conversations", newChat: "Nouvelle conversation", closedTag: "Fermée", untitled: "Conversation", chatOn: "Chat du",
    offlineBanner: "Vous êtes hors ligne. Reconnectez-vous pour écrire.",
    listError: "Impossible de charger vos conversations.", threadError: "Impossible de charger cette conversation. Nouvel essai…",
    messages: "Messages", personJoined: "Une personne a rejoint le chat", team: "Équipe support",
    working: ["Je regarde…", "Je consulte votre compte…", "Presque prêt. Une réponse détaillée peut prendre une minute."],
    checking: "Je vérifie la commande",
    waiting: "Votre message est ajouté. Une personne de l'équipe vous répondra ici.",
    staffHint: "C'est une démo : vous êtes aussi l'équipe.", staffLink: "Répondre depuis les demandes →",
    failed: "Aucune réponse reçue.", tooFast: "Trop de messages. Attendez un instant.",
    aiLimit: "La démo a épuisé son IA pour le moment. Réessayez dans quelques heures. Les commandes et le côté équipe marchent toujours.",
    retry: "Réessayer", closed: "Cette conversation est fermée.", startNew: "En ouvrir une autre",
    message: "Message", placeholder: "Posez votre question", send: "Envoyer le message",
    arrives: "Arrivée", yourOrder: "Votre commande", order: "Commande", tracking: "Suivi",
    timeline: ["Commandée", "Expédiée", "En route", "Livrée"],
    startA: "Bonjour,", startB: "que se passe-t-il ?",
    tiles: [
      { label: "Suivre ma commande", hint: "Voir où elle est", text: "Où est ma commande ?" },
      { label: "Faire un retour", hint: "Dites-nous ce qui ne va pas", text: "J'aimerais faire un retour." },
      { label: "Changer d'adresse", hint: "Avant l'expédition", text: "Je dois changer mon adresse de livraison." },
      { label: "Parler à une personne", hint: "On transmet à l'équipe", text: "J'aimerais parler à une personne." },
    ],
    gateA: "Bonjour.", gateB: "Qui êtes-vous ?", gateText: "Choisissez un client pour essayer le chat à sa place.",
  },
  demo: {
    note: "Tout ce que vous faites reste dans votre propre copie de la démo.",
    reset: "Recommencer", confirm: "Effacer vos chats et vos changements, et repartir d'une démo neuve ?", failed: "La remise à zéro a échoué. Réessayez.",
  },
  inbox: {
    title: "Demandes", requests: "Demandes", open: "Ouvertes", resolved: "Résolues", loading: "Chargement des demandes",
    nothing: "Rien en attente.", noneResolved: "Aucune demande résolue.",
    pick: "Choisissez une demande", empty: "Rien en attente",
    hint: "L'assistant s'occupe des autres chats. Les demandes qui ont besoin d'une personne arrivent ici.",
    loadError: "Impossible de charger les demandes. Nouvel essai…", threadError: "Impossible de charger cette conversation. Nouvel essai…",
    saveError: "Non enregistré. Réessayez.",
    back: "Retour", details: "Détails", close: "Fermer", reopen: "Rouvrir", resolve: "Résoudre", conversation: "Conversation",
    loadingThread: "Chargement de la conversation…", noMessages: "Aucun message dans cette conversation.",
    team: "Équipe support", assistant: "Assistant", replyTo: "Répondre à", placeholder: "Écrire une réponse", send: "Envoyer",
    caseDetails: "Détails de la demande", summary: "Résumé", request: "Demande", priority: "Priorité", status: "Statut",
    order: "Commande", total: "Total", tracking: "Suivi", arrives: "Prévue le", customer: "Client", name: "Nom", other: "Autres demandes",
    guest: "Invité", now: "à l'instant", minutes: "min", hours: "h", days: "j",
  },
  orders: {
    title: "Commandes", intro: "Les commandes que l'assistant peut consulter dans le chat.", all: "Toutes",
    error: "Impossible de charger les commandes. Actualisez pour réessayer.", loading: "Chargement…",
  },
  dashboard: {
    title: "Tableau de bord", intro: "L'état du support en ce moment, avec des clients et des commandes inventés.",
    error: "Impossible de charger les chiffres. Actualisez pour réessayer.", loading: "Chargement…",
    messages: "Messages traités", open: "Demandes ouvertes", resolved: "Demandes résolues", replyTime: "Temps de réponse moyen",
    perDay: "Questions par jour, 7 derniers jours", byStatus: "Commandes par statut", byPriority: "Demandes ouvertes par priorité",
    waiting: "En attente d'une personne", nothing: "Rien en attente.",
  },
}

export const MESSAGES: Record<Lang, Messages> = { en, fr }

const LOCALE: Record<Lang, string> = { en: "en-CA", fr: "fr-CA" }

export const money = (lang: Lang, amount: number): string =>
  new Intl.NumberFormat(LOCALE[lang], { style: "currency", currency: "CAD", currencyDisplay: "narrowSymbol" }).format(amount)

export function shortDate(lang: Lang, value: string): string {
  // A bare date is parsed as UTC midnight, which shows as the day before in the Americas
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(LOCALE[lang], { month: "short", day: "numeric" })
}

export const weekday = (lang: Lang, daysAgo: number, now = new Date()): string =>
  new Date(now.getTime() - daysAgo * 86_400_000).toLocaleDateString(LOCALE[lang], { weekday: "short", timeZone: "UTC" })
