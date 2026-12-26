import { type BrowserContext, test as base, expect } from '@playwright/test'
import { SIGNED_OUT, signIn } from './helpers.ts'
import { TestServer } from './server.ts'

interface Fixtures {
  /** Admet les messages que Chrome écrit pour ces réponses ou ces erreurs de connexion, provoquées exprès par le test. */
  allowStatus: (...statuses: (number | 'ERR_CONNECTION_REFUSED')[]) => void
}

interface WorkerFixtures {
  server: TestServer
  /** La session du premier compte, ouverte une fois par le formulaire, et le jeton que l'application envoie avec. */
  signedIn: { session: Awaited<ReturnType<BrowserContext['storageState']>>; authorization: string }
}

export const test = base.extend<Fixtures, WorkerFixtures>({
  server: [
    async ({}, use, info) => {
      const server = await TestServer.start(info.parallelIndex)
      await use(server)
      await server.stop()
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  signedIn: [
    async ({ browser, server }, use) => {
      const page = await browser.newPage({ baseURL: server.url, storageState: SIGNED_OUT })
      await page.goto('/')
      const request = page.waitForRequest('**/api/dashboard')
      await signIn(page)
      const authorization = (await (await request).headerValue('authorization'))!
      const session = await page.context().storageState()
      await page.close()
      await use({ session, authorization })
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ server }, use) => use(server.url),
  // Chaque test part connecté, sauf avec `test.use({ storageState: SIGNED_OUT })`.
  storageState: async ({ signedIn }, use) => use(signedIn.session),
  // Les appels directs à l'API portent le même jeton que l'application.
  request: async ({ playwright, server, signedIn }, use) => {
    const extraHTTPHeaders = { Authorization: signedIn.authorization }
    const request = await playwright.request.newContext({ baseURL: server.url, extraHTTPHeaders })
    await use(request)
    await request.dispose()
  },

  // Automatique : données d'exemple avant chaque test, puis aucune erreur de console et aucune requête
  // hors de l'application et du faux Supabase Auth pendant le test.
  allowStatus: [
    async ({ page, server }, use) => {
      await server.seed()
      const allowed = new Set<string>()
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(`Exception : ${error.message}`))
      page.on('console', (message) => {
        if (message.type() !== 'error' && message.type() !== 'warning') return
        const status = /^Failed to load resource: (?:.*status of |net::)(\w+)/.exec(message.text())?.[1]
        if (!status || !allowed.has(status)) problems.push(`Console : ${message.text()}`)
      })
      page.on('request', (request) => {
        const url = new URL(request.url())
        const isKnown = [server.url, server.authUrl].includes(url.origin)
        if (url.protocol.startsWith('http') && !isKnown) problems.push(`Internet : ${url.href}`)
      })
      await use((...statuses) => statuses.forEach((status) => allowed.add(String(status))))
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
