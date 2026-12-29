import { NextRequest, NextResponse } from "next/server"
import { LANG_COOKIE, isLang, preferredLang } from "@/lib/i18n"
import { VISITOR_COOKIE, VISITOR_MAX_AGE, isPublicRoute, isVisitorId } from "@/lib/visitor"

// Runs before every page and API call:
// - gives each browser a random ID, which selects its private copy of the demo data
// - proxies /backend/* to the API (API_ORIGIN + API_ACCESS_KEY), so no key reaches the browser
// - with SITE_PASSWORD set, locks the site and opens every API route to whoever has the password
export function middleware(request: NextRequest) {
  const { SITE_PASSWORD } = process.env
  const { pathname } = request.nextUrl
  if (SITE_PASSWORD && !hasPassword(request, SITE_PASSWORD)) {
    return new NextResponse("Password required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="CustoFlow"' },
    })
  }
  if (pathname.startsWith("/backend/")) return proxy(request, pathname.slice("/backend".length))
  if (pathname === "/reset" && request.method === "POST") {
    return withVisitor(new NextResponse(null, { status: 204 }), crypto.randomUUID())
  }
  return page(request)
}

function page(request: NextRequest) {
  const lang = request.cookies.get(LANG_COOKIE)?.value
  // Set on the request too, so the first page is already in the right language
  if (!isLang(lang)) request.cookies.set(LANG_COOKIE, preferredLang(request.headers.get("accept-language")))
  const visitor = request.cookies.get(VISITOR_COOKIE)?.value
  return withVisitor(NextResponse.next({ request }), isVisitorId(visitor) ? visitor : crypto.randomUUID())
}

function withVisitor(response: NextResponse, id: string) {
  response.cookies.set(VISITOR_COOKIE, id, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: VISITOR_MAX_AGE,
  })
  return response
}

function proxy(request: NextRequest, path: string) {
  const { SITE_PASSWORD, PUBLIC_API_PROXY, API_ORIGIN, API_ACCESS_KEY, API_ADMIN_KEY } = process.env
  if ((!SITE_PASSWORD && PUBLIC_API_PROXY !== "true") || !API_ORIGIN || !API_ACCESS_KEY) {
    return refuse(503, "API proxy is not configured")
  }
  if (!SITE_PASSWORD && !isPublicRoute(request.method, path)) return refuse(404, "Not found")
  const visitor = request.cookies.get(VISITOR_COOKIE)?.value
  if (!isVisitorId(visitor)) return refuse(403, "Open the site first: it needs its cookie to give you a private demo")

  const headers = new Headers(request.headers)
  headers.delete("authorization")
  headers.delete("cookie")
  headers.set("x-access-key", API_ACCESS_KEY)
  headers.set("x-visitor-id", visitor)
  if (API_ADMIN_KEY) headers.set("x-admin-key", API_ADMIN_KEY)
  const target = new URL(API_ORIGIN.replace(/\/$/, "") + path + request.nextUrl.search)
  return NextResponse.rewrite(target, { request: { headers } })
}

const refuse = (status: number, detail: string) => NextResponse.json({ detail }, { status })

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

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"] }
