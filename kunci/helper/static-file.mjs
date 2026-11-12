import { createReadStream } from 'node:fs'

/**
 * Stream a file into a response without letting a read failure kill the helper.
 *
 * `createReadStream(file).pipe(res)` has no 'error' listener, so a file the OS refuses
 * to open (EPERM under macOS privacy rules, EACCES, a file deleted mid-build) threw an
 * unhandled 'error' event and took the whole LaunchAgent down. Only this request fails.
 */
export function pipeFile(file, res) {
  createReadStream(file)
    .on('error', () => {
      if (!res.headersSent) res.writeHead(500)
      res.destroy()
    })
    .pipe(res)
}
