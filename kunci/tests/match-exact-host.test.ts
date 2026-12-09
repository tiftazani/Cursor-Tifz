import { describe, expect, it } from 'vitest'
import { domainsMatch, entryMatchesPage } from '../src/lib/match'
import { domainsMatch as extDomainsMatch, matchesForUrl } from '../extension/crypto.js'

// A login is offered only on the exact host it was saved for. A parent domain, a
// child subdomain and a sibling subdomain are all different places. On loopback the
// port is part of the host. `www.` is the one normalisation kept: it is not a
// different site.
const cases: [saved: string, page: string, offered: boolean][] = [
  ['http://localhost:3000', 'http://localhost:3000/login', true],
  ['http://localhost:3000', 'http://localhost:5173', false],
  ['http://localhost', 'http://localhost:3000', false],
  ['http://localhost:3000', 'http://127.0.0.1:3000', false],
  ['https://def.abc.xxx.com', 'https://def.abc.xxx.com/login', true],
  ['https://def.abc.xxx.com', 'https://abc.xxx.com', false],
  ['https://def.abc.xxx.com', 'https://xxx.com', false],
  ['https://abc.xxx.com', 'https://def.abc.xxx.com', false],
  ['https://xxx.com', 'https://abc.xxx.com', false],
  ['https://xxx.com', 'https://def.abc.xxx.com', false],
  ['https://abc.xxx.com', 'https://ghi.xxx.com', false],
  ['https://www.xxx.com', 'https://xxx.com', true],
  ['https://xxx.com', 'https://www.xxx.com/masuk', true],
]

describe('a login is offered only on the exact host it was saved for', () => {
  it.each(cases)('saved %s, page %s -> %s', (saved, page, offered) => {
    expect(domainsMatch(saved, page)).toBe(offered)
    expect(extDomainsMatch(saved, page)).toBe(offered)
    const entry = { id: 'x', type: 'login', name: 'Akun', url: saved }
    expect(entryMatchesPage(entry, page)).toBe(offered)
    expect(matchesForUrl([entry], page).length).toBe(offered ? 1 : 0)
  })

  it('an entry name does not reach past the saved host', () => {
    // Named after the parent site, saved for a deep subdomain: the name must not
    // carry it back to the parent or across to a sibling.
    const entry = { id: 'n', type: 'login', name: 'xxx', url: 'https://def.abc.xxx.com' }
    for (const page of ['https://xxx.com', 'https://abc.xxx.com', 'https://ghi.xxx.com']) {
      expect(entryMatchesPage(entry, page)).toBe(false)
      expect(matchesForUrl([entry], page)).toEqual([])
    }
  })

  it('an entry without a url is offered only where its name is the exact host', () => {
    const page = (p: string, e: { name?: string; appName?: string }) => {
      const entry = { id: 'u', type: 'login', ...e }
      const web = entryMatchesPage(entry, p)
      expect(matchesForUrl([entry], p).length).toBe(web ? 1 : 0)
      return web
    }
    expect(page('https://def.abc.xxx.com', { name: 'def.abc.xxx.com' })).toBe(true)
    expect(page('https://abc.xxx.com', { name: 'def.abc.xxx.com' })).toBe(false)
    expect(page('https://def.abc.xxx.com', { name: 'xxx.com' })).toBe(false)
    // A bare service name stands for the site itself, not for its subdomains.
    expect(page('https://xxx.com', { name: 'xxx' })).toBe(true)
    expect(page('https://www.xxx.com', { name: 'xxx' })).toBe(true)
    expect(page('https://abc.xxx.com', { name: 'xxx' })).toBe(false)
    expect(page('https://app.slack.com', { name: 'slack', appName: 'Slack' })).toBe(false)
    expect(page('https://bank.com.au', { name: 'bank' })).toBe(true)
  })
})
