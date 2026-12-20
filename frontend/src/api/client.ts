export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`/api${path}`)
  if (!response.ok) {
    throw new Error(`API エラー (${response.status})`)
  }
  return response.json()
}
