import { useState, useSyncExternalStore } from 'react'
import { env } from '@/lib/env'
import { readLocal, writeLocal } from '@/lib/localPrefs'
import { detectMobilePlatform } from '@/features/install/platform'

const SHARED_KEY = 'poupi.shared-at'

export const SHARE_TEXT = 'Tô usando o Poupi pra organizar as contas aqui de casa. Dá uma olhada:'
export const SHARE_URL = env.siteUrl
export const SHARE_MESSAGE = `${SHARE_TEXT} ${SHARE_URL}`

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function hasShared(): boolean {
  return readLocal(SHARED_KEY) !== null
}

export function markShared(): void {
  writeLocal(SHARED_KEY, String(Date.now()))
  listeners.forEach((listener) => listener())
}

export function useHasShared(): boolean {
  return useSyncExternalStore(subscribe, hasShared)
}

export function whatsappLink(): string {
  return `https://wa.me/?text=${encodeURIComponent(SHARE_MESSAGE)}`
}

function canShareNatively(): boolean {
  return detectMobilePlatform() !== null && typeof navigator.share === 'function'
}

export function useSharePoupi() {
  const [sheetOpen, setSheetOpen] = useState(false)

  const share = async () => {
    if (!canShareNatively()) {
      setSheetOpen(true)
      return
    }
    try {
      await navigator.share({ title: 'Poupi', text: SHARE_TEXT, url: SHARE_URL })
      markShared()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setSheetOpen(true)
    }
  }

  return { share, sheetOpen, closeSheet: () => setSheetOpen(false) }
}
