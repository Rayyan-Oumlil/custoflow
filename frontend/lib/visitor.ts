// What an anonymous visitor may ask of the API, and which private copy of the demo they get.
export const VISITOR_COOKIE = "cf_visitor"
export const VISITOR_MAX_AGE = 60 * 60 * 24 * 14 // the API drops copies unused for 14 days

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export const isVisitorId = (value: string | undefined): value is string => UUID.test(value ?? "")

// The site calls these and nothing else, so nothing else is reachable without SITE_PASSWORD
const PUBLIC_ROUTES: [string, RegExp][] = [
  ["GET", /^\/sessions\/by-customer\/[\w-]+$/],
  ["GET", /^\/history\/[\w-]+$/],
  ["GET", /^\/orders(\/\w+)?$/],
  ["GET", /^\/tickets$/],
  ["GET", /^\/tickets\/[\w-]+\/summary$/],
  ["GET", /^\/analytics(\/daily|\/insights)?$/],
  ["GET", /^\/refunds$/],
  ["GET", /^\/attachments\/[0-9a-f]{32}$/],
  ["POST", /^\/sessions\/create$/],
  ["POST", /^\/chat$/],
  ["POST", /^\/tickets\/[\w-]+\/(message|draft)$/],
  ["POST", /^\/ratings$/],
  ["PUT", /^\/(tickets|refunds)\/[\w-]+\/status$/],
]

export const isPublicRoute = (method: string, path: string): boolean =>
  PUBLIC_ROUTES.some(([allowed, pattern]) => allowed === method && pattern.test(path))
