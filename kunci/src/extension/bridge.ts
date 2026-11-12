import type { EncryptedBlob } from '../types'
import { isEncryptedBlob } from '../lib/crypto'
import { bytesToB64 } from '../lib/encoding'

const SYNC = 'KUNCI_VAULT_SYNC'

export function syncExtension(blob: EncryptedBlob): void {
  window.postMessage({ type: SYNC, blob }, '*')
}

/** Open the extension with the dek the app already has, so it does not ask for the master password again. */
export function unlockExtension(blob: EncryptedBlob, dekBytes: Uint8Array): void {
  // Own origin only: the dek must never be posted to a frame of another site.
  window.postMessage({ type: 'KUNCI_VAULT_UNLOCK', blob, dekB64: bytesToB64(dekBytes) }, window.location.origin)
}

export function notifyExtensionLock(): void {
  window.postMessage({ type: 'KUNCI_VAULT_LOCK' }, '*')
}

export function requestExtensionBlob(): void {
  window.postMessage({ type: 'KUNCI_REQUEST_BLOB' }, '*')
}

export function listenExtensionVault(onBlob: (blob: EncryptedBlob) => void): () => void {
  const onMessage = (event: MessageEvent) => {
    if (event.source !== window) return
    if (event.data?.type === 'KUNCI_BLOB_FROM_EXT' && isEncryptedBlob(event.data.blob)) {
      onBlob(event.data.blob)
    }
  }
  window.addEventListener('message', onMessage)
  return () => window.removeEventListener('message', onMessage)
}
