import type { Entry, Vault } from '../types'

/**
 * Join a local vault with one the extension saved at the same time.
 *
 * The local vault is the base and nothing in it is removed:
 * - A local entry takes the other side's copy when that copy has a newer `updatedAt`.
 *   `lastUsedAt` is the later of the two, so a fill on one side never rolls back a
 *   credential edited on the other.
 * - A local entry stays in the list it is in. Only the web trashes, so an extension
 *   copy in `entries` of an id the web trashed is older than that move; its content
 *   can still be the newer one (a fresh capture), and that content goes to the trash.
 * - Ids only the other side has are added in its order, in the list they are in,
 *   unless they are in `purged`: deleted for good on the web. A purge leaves no trace
 *   in the vault, so without that set an older extension copy would bring it back.
 * - An id that appears more than once locally is left as it is. Which copy the other
 *   side's entry belongs to cannot be told, and rewriting both would lose one.
 *
 * Settings and link health stay local: the extension does not edit them.
 */
export function mergeVaults(local: Vault, other: Vault, purged: ReadonlySet<string> = new Set()): Vault {
  const localCount = new Map<string, number>()
  for (const e of [...local.entries, ...local.trash]) localCount.set(e.id, (localCount.get(e.id) ?? 0) + 1)

  const theirs = new Map<string, Entry>()
  for (const e of [...other.entries, ...other.trash]) {
    const held = theirs.get(e.id)
    if (!held || e.updatedAt > held.updatedAt) theirs.set(e.id, e)
  }

  const update = (mine: Entry): Entry => {
    const copy = theirs.get(mine.id)
    if (!copy || localCount.get(mine.id) !== 1) return mine
    const base = copy.updatedAt > mine.updatedAt ? copy : mine
    const used = Math.max(mine.lastUsedAt ?? 0, copy.lastUsedAt ?? 0)
    return used > (base.lastUsedAt ?? 0) ? { ...base, lastUsedAt: used } : base
  }

  const entries = local.entries.map(update)
  const trash = local.trash.map(update)
  const added = new Set<string>()
  const addFrom = (list: Entry[], into: Entry[]) => {
    for (const e of list) {
      if (localCount.has(e.id) || purged.has(e.id) || added.has(e.id)) continue
      added.add(e.id)
      into.push(theirs.get(e.id)!)
    }
  }
  addFrom(other.entries, entries)
  addFrom(other.trash, trash)
  return { ...local, entries, trash }
}

/** Ids `before` held (in entries or trash) that `after` no longer holds anywhere. */
export function droppedIds(before: Vault, after: Vault): string[] {
  const kept = new Set([...after.entries, ...after.trash].map((e) => e.id))
  return [...before.entries, ...before.trash].map((e) => e.id).filter((id) => !kept.has(id))
}

/**
 * Same vault content. Compared as JSON, so a different key order reads as a change:
 * a false answer can only cost one extra write, never skip a needed one.
 */
export function sameVault(a: Vault, b: Vault): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
