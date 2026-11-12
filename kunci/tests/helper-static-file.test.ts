import { afterAll, beforeAll, expect, it } from 'vitest'
import { createServer, type Server } from 'node:http'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pipeFile } from '../helper/static-file.mjs'

// The helper died with "Unhandled 'error' event … EPERM … dist/index.html": one file
// the OS refused to open took the whole LaunchAgent down. A read failure must only
// fail that one request and leave the server answering.
let dir: string
let server: Server
let base: string

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'kunci-static-'))
  writeFileSync(join(dir, 'ok.html'), 'hello')
  writeFileSync(join(dir, 'locked.html'), 'secret')
  chmodSync(join(dir, 'locked.html'), 0o000)
  server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' })
    pipeFile(join(dir, req.url === '/locked' ? 'locked.html' : 'ok.html'), res)
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const addr = server.address()
  base = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`
})

afterAll(() => {
  server?.close()
  chmodSync(join(dir, 'locked.html'), 0o600)
  rmSync(dir, { recursive: true, force: true })
})

it('serves a readable file', async () => {
  expect(await (await fetch(`${base}/ok`)).text()).toBe('hello')
})

it('keeps serving after a file it cannot open', async () => {
  await fetch(`${base}/locked`).then((r) => r.text()).catch(() => undefined)
  expect(server.listening).toBe(true)
  expect(await (await fetch(`${base}/ok`)).text()).toBe('hello')
})
