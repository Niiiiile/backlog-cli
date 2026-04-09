export interface BacklogClient {
  get: <T>(path: string, params?: Record<string, unknown>) => Promise<T>
  post: <T>(path: string, body?: Record<string, unknown>) => Promise<T>
  patch: <T>(path: string, body?: Record<string, unknown>) => Promise<T>
  delete: <T>(path: string) => Promise<T>
}

function toFormPairs(obj: Record<string, unknown>): [string, string][] {
  const pairs: [string, string][] = []
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) {
      for (const item of value) {
        pairs.push([`${key}[]`, String(item)])
      }
    } else {
      pairs.push([key, String(value)])
    }
  }
  return pairs
}

export function createClient(baseUrl: string, apiKey: string): BacklogClient {
  const base = baseUrl.replace(/\/$/, '')

  async function request<T>(
    method: string,
    path: string,
    params?: Record<string, unknown>,
    body?: Record<string, unknown>,
  ): Promise<T> {
    const url = new URL(`${base}/api/v2${path}`)
    url.searchParams.set('apiKey', apiKey)

    if (params) {
      for (const [k, v] of toFormPairs(params)) {
        url.searchParams.append(k, v)
      }
    }

    const init: RequestInit = { method }
    if (body) {
      init.headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
      init.body = new URLSearchParams(toFormPairs(body))
    }

    const res = await fetch(url.toString(), init)
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Backlog API エラー [${res.status}]: ${text}`)
    }
    return res.json() as Promise<T>
  }

  return {
    get: (path, params) => request('GET', path, params),
    post: (path, body) => request('POST', path, undefined, body),
    patch: (path, body) => request('PATCH', path, undefined, body),
    delete: (path) => request('DELETE', path),
  }
}
