async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`/api${path}`, init)
  if (!response.ok) {
    throw new Error(`API エラー (${response.status})`)
  }
  return response
}

export async function getJson<T>(path: string): Promise<T> {
  const response = await request(path)
  return response.json()
}

export async function postJson(path: string, body: unknown): Promise<void> {
  await request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function deleteResource(path: string): Promise<void> {
  await request(path, { method: 'DELETE' })
}
