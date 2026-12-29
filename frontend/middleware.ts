import { NextRequest, NextResponse } from "next/server"

// Private deployment: set SITE_PASSWORD to lock the site, and API_ORIGIN + API_ACCESS_KEY
// (with NEXT_PUBLIC_API_URL=/backend) to proxy the API so no key ever reaches the browser.
// With none of them set, this does nothing.
export function middleware(request: NextRequest) {
  const { SITE_PASSWORD, API_ORIGIN, API_ACCESS_KEY, API_ADMIN_KEY } = process.env
  const { pathname, search } = request.nextUrl
  const isApi = pathname.startsWith("/backend/")

  if (SITE_PASSWORD && !hasPassword(request, SITE_PASSWORD)) {
    return new NextResponse("Password required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="CustoFlow"' },
    })
  }
  if (!isApi) return NextResponse.next()

  // Never forward to the API (and hand it our keys) without a password in front,
  // unless PUBLIC_API_PROXY=true says anyone may use it
  const isAllowed = SITE_PASSWORD || process.env.PUBLIC_API_PROXY === "true"
  if (!isAllowed || !API_ORIGIN || !API_ACCESS_KEY) {
    return new NextResponse("API proxy is not configured", { status: 503 })
  }
  const headers = new Headers(request.headers)
  headers.delete("authorization")
  headers.set("x-access-key", API_ACCESS_KEY)
  // Anonymous visitors may read the staff pages, but only a password holder may change anything
  const isRead = request.method === "GET" || request.method === "HEAD"
  if (API_ADMIN_KEY && (SITE_PASSWORD || isRead)) headers.set("x-admin-key", API_ADMIN_KEY)
  const target = new URL(API_ORIGIN.replace(/\/$/, "") + pathname.slice("/backend".length) + search)
  return NextResponse.rewrite(target, { request: { headers } })
}

function hasPassword(request: NextRequest, password: string): boolean {
  const [scheme, encoded] = (request.headers.get("authorization") ?? "").split(" ")
  if (scheme !== "Basic" || !encoded) return false
  try {
    const decoded = atob(encoded)
    return decoded.slice(decoded.indexOf(":") + 1) === password
  } catch {
    return false
  }
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] }
