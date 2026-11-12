import { afterEach, expect, it, vi } from 'vitest'
import { unlockExtension } from '../src/extension/bridge'

afterEach(() => {
  vi.unstubAllGlobals()
})

// The dek opens the whole vault. Posting it with '*' would hand it to any frame of any
// origin that the page embeds; it must only go to the Kunci page itself.
it('posts the dek to the app origin only, never to *', () => {
  const posted: { data: unknown; target: string }[] = []
  vi.stubGlobal('window', {
    location: { origin: 'https://kunci.tiftazani-cuciin.workers.dev' },
    postMessage: (data: unknown, target: string) => posted.push({ data, target }),
  })
  const blob = { v: 2, kdf: 'PBKDF2-SHA256', iter: 1, salt: 'cw==', iv: 'aQ==', data: 'ZA==', savedAt: 1 } as never
  unlockExtension(blob, new Uint8Array([1, 2, 3]))
  expect(posted).toEqual([
    { data: { type: 'KUNCI_VAULT_UNLOCK', blob, dekB64: 'AQID' }, target: 'https://kunci.tiftazani-cuciin.workers.dev' },
  ])
})
