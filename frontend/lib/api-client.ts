// The middleware proxies /backend to the API and adds the keys
const BASE = "/backend"

export class ApiError extends Error {
  constructor(readonly status: number, readonly detail: string) {
    super(`API error (${status}): ${detail}`)
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(BASE + path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({ detail: response.statusText }))
    throw new ApiError(response.status, String(detail))
  }
  return response.json()
}

export const apiClient = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
}
