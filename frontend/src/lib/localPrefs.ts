const LIST_LIMIT = 60

export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

export function readLocalList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(readLocal(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function addToLocalList(key: string, value: string): void {
  const list = readLocalList(key).filter((item) => item !== value)
  writeLocal(key, JSON.stringify([...list, value].slice(-LIST_LIMIT)))
}
