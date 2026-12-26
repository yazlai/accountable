import { beforeEach, expect, test, vi } from 'vitest'
import { watchSession } from '../auth/session'
import { authConfig, fakeServer, storeSession } from '../test/helpers'
import { api, isNotFound } from './client'

beforeEach(() => localStorage.clear())

const failure = (request: Promise<unknown>) =>
  request.then(
    () => expect.unreachable('la demande aurait dû échouer'),
    (error: unknown) => error,
  )

test('une saisie refusée porte le message de chaque champ', async () => {
  fakeServer({ 'POST /contacts': [422, { errors: { name: 'Saisissez un nom.' } }] })
  const error = await failure(api('POST', '/contacts', { name: '' }))
  expect(error).toMatchObject({ status: 422, errors: { name: 'Saisissez un nom.' }, message: 'Saisissez un nom.' })
  expect(isNotFound(error)).toBe(false)
})

test('un refus sans explication a tout de même un message', async () => {
  fakeServer({ 'GET /contacts/9': [404, {}] })
  const error = await failure(api('GET', '/contacts/9'))
  expect(error).toMatchObject({ message: 'La demande a été refusée.' })
  expect(isNotFound(error)).toBe(true)
})

test('une suppression ne renvoie rien', async () => {
  fakeServer({ 'DELETE /contacts/1': [204] })
  await expect(api('DELETE', '/contacts/1')).resolves.toBeUndefined()
})

test('une réponse vide de Vite signale un serveur arrêté', async () => {
  fakeServer({ 'GET /contacts': [500] })
  expect(await failure(api('GET', '/contacts'))).toMatchObject({
    message: expect.stringContaining('Accountable ne répond pas.'),
  })
})

test('une demande annulée n’est pas prise pour un serveur arrêté', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new DOMException('', 'AbortError')))
  const error = await failure(api('GET', '/contacts'))
  expect(error).toMatchObject({ name: 'AbortError' })
})

test('sans session, la demande part sans jeton', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json({}))
  vi.stubGlobal('fetch', fetch)
  await api('GET', '/config')
  expect(new Headers(fetch.mock.calls[0]?.[1]?.headers).has('Authorization')).toBe(false)
})

test('chaque demande porte le jeton de la session', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => Response.json({}))
  vi.stubGlobal('fetch', fetch)
  storeSession()
  const stopWatching = watchSession(authConfig, () => {})
  await api('GET', '/contacts')
  await api('POST', '/contacts', { name: 'Camille Roy' })
  const headers = fetch.mock.calls.map(([, init]) => new Headers(init?.headers))
  expect(headers.map((sent) => sent.get('Authorization'))).toEqual(['Bearer jeton', 'Bearer jeton'])
  expect(headers[1]?.get('Content-Type')).toBe('application/json')
  stopWatching()
})

test.each([
  [401, null],
  [503, 'marie'],
])('après un code %i, la personne connectée est %s', async (status, expected) => {
  fakeServer({
    'GET /contacts': [status, { errors: { server: 'Refusé.' } }],
    'POST http://supabase.test/auth/v1/logout?scope=local': [204],
  })
  storeSession()
  const onUserChange = vi.fn()
  const stopWatching = watchSession(authConfig, onUserChange)
  await vi.waitFor(() => expect(onUserChange).toHaveBeenCalledWith('marie'))
  expect(await failure(api('GET', '/contacts'))).toMatchObject({ status, message: 'Refusé.' })
  // Une fermeture de session éventuelle se termine après la réponse.
  await new Promise((resolve) => setTimeout(resolve, 10))
  expect(onUserChange).toHaveBeenLastCalledWith(expected)
  stopWatching()
})
