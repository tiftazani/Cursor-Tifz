import { describe, expect, it } from 'vitest'
import { droppedIds, mergeVaults, sameVault } from '../src/lib/vault-merge'
import { DEFAULT_SETTINGS, type Entry, type Vault } from '../src/types'

function login(id: string, extra: Partial<Entry> = {}): Entry {
  return {
    id,
    type: 'login',
    name: id,
    urls: [],
    tags: [],
    favorite: false,
    customFields: [],
    history: [],
    createdAt: 1,
    updatedAt: 1,
    ...extra,
  }
}

function vault(entries: Entry[], trash: Entry[] = [], settings = DEFAULT_SETTINGS): Vault {
  return { version: 1, entries, trash, settings, linkHealth: {} }
}

describe('mergeVaults: web save racing an extension save', () => {
  it('keeps the login the extension saved while the web save was in flight', () => {
    // Web built `next` from a vault that did not have X yet, and edited A.
    const web = vault([login('A', { name: 'A baru', updatedAt: 5 })])
    // The extension saved X on top of the old vault.
    const ext = vault([login('X', { updatedAt: 4 }), login('A', { updatedAt: 1 })])
    const merged = mergeVaults(web, ext)
    expect(merged.entries.map((e) => e.id).sort()).toEqual(['A', 'X'])
    expect(merged.entries.find((e) => e.id === 'A')?.name).toBe('A baru')
  })

  it('takes the newer copy of one entry and keeps it where that copy lives', () => {
    const web = vault([], [login('A', { updatedAt: 9 })]) // moved to trash on the web
    const ext = vault([login('A', { updatedAt: 3, lastUsedAt: 8 })])
    const merged = mergeVaults(web, ext)
    expect(merged.entries).toEqual([])
    expect(merged.trash.map((e) => e.id)).toEqual(['A'])

    const updated = mergeVaults(vault([login('B', { password: 'lama', updatedAt: 2 })]), vault([login('B', { password: 'baru', updatedAt: 7 })]))
    expect(updated.entries[0].password).toBe('baru')
  })

  it('counts a newer last-used stamp when the edit time is equal', () => {
    const merged = mergeVaults(vault([login('A', { lastUsedAt: 2 })]), vault([login('A', { lastUsedAt: 6 })]))
    expect(merged.entries[0].lastUsedAt).toBe(6)
  })

  it('does not resurrect a known id after a web purge', () => {
    const merged = mergeVaults(vault([]), vault([login('A')]), new Set(['A']))
    expect(merged.entries).toEqual([])
    expect(merged.trash).toEqual([])
  })

  it('does not undo a web move to trash even when an extension capture is newer', () => {
    const merged = mergeVaults(vault([], [login('A', { updatedAt: 3 })]), vault([login('A', { updatedAt: 9 })]))
    expect(merged.entries).toEqual([])
    expect(merged.trash.map((e) => e.id)).toEqual(['A'])
  })

  it('does not roll back credentials when only lastUsedAt is newer', () => {
    const merged = mergeVaults(
      vault([login('A', { password: 'baru', updatedAt: 7, lastUsedAt: 3 })]),
      vault([login('A', { password: 'lama', updatedAt: 2, lastUsedAt: 10 })]),
    )
    expect(merged.entries[0].password).toBe('baru')
    expect(merged.entries[0].lastUsedAt).toBe(10)
  })

  it('keeps two local entries that share an id instead of folding them into one', () => {
    const web = vault([login('A', { name: 'satu', updatedAt: 2 }), login('A', { name: 'dua', updatedAt: 3 })])
    const merged = mergeVaults(web, vault([login('A', { name: 'ekstensi', updatedAt: 9 }), login('X')]))
    expect(merged.entries.map((e) => e.name)).toEqual(['satu', 'dua', 'X'])
  })

  it('keeps the local settings', () => {
    const local = vault([], [], { ...DEFAULT_SETTINGS, autoLockSeconds: 60 })
    expect(mergeVaults(local, vault([])).settings.autoLockSeconds).toBe(60)
  })
})

describe('droppedIds and sameVault', () => {
  it('counts only ids gone from both lists, not a move to the trash', () => {
    const before = vault([login('A'), login('B')], [login('C')])
    const after = vault([login('A')], [login('B')])
    expect(droppedIds(before, after)).toEqual(['C'])
  })

  it('tells a real change apart from an identical vault', () => {
    const a = vault([login('A')])
    expect(sameVault(a, vault([login('A')]))).toBe(true)
    expect(sameVault(a, vault([login('A', { updatedAt: 2 })]))).toBe(false)
    expect(sameVault(a, vault([], [login('A')]))).toBe(false)
    expect(sameVault(a, vault([login('A')], [], { ...DEFAULT_SETTINGS, autoLockSeconds: 60 }))).toBe(false)
  })
})
