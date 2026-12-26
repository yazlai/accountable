import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { authConfig, fakeServer, session, storeSession } from '../test/helpers'
import { accessToken, endRefusedSession, signIn, signOut, watchSession } from './session'

const SIGN_IN = 'POST http://supabase.test/auth/v1/token?grant_type=password'
const REFRESH = 'POST http://supabase.test/auth/v1/token?grant_type=refresh_token'
const SIGN_OUT = 'POST http://supabase.test/auth/v1/logout?scope=local'
const EXPIRED = { expires_at: 1 }

let stopWatching = () => {}

/** Suit la session et attend le premier état. Renvoie les personnes connectées tour à tour. */
async function watch() {
  const users: (string | null)[] = []
  stopWatching = watchSession(authConfig, (userId) => users.push(userId))
  await vi.waitFor(() => expect(users).not.toHaveLength(0))
  return users
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  stopWatching()
  vi.useRealTimers()
})

test('sans session, il n’y a ni personne ni jeton', async () => {
  expect(await watch()).toEqual([null])
  expect(await accessToken()).toBeUndefined()
})

test('la connexion envoie l’e-mail et le mot de passe, puis fournit le jeton', async () => {
  const writes = fakeServer({ [SIGN_IN]: [200, session()] })
  const users = await watch()
  await signIn('marie.dupont@entreprise.example', 'secret')
  expect(writes).toMatchObject([{ body: { email: 'marie.dupont@entreprise.example', password: 'secret' } }])
  expect(users).toEqual([null, 'marie'])
  expect(await accessToken()).toBe('jeton')
})

test('la session enregistrée est reprise à l’ouverture', async () => {
  storeSession()
  expect(await watch()).toEqual(['marie'])
  expect(await accessToken()).toBe('jeton')
})

test('un jeton expiré est renouvelé', async () => {
  fakeServer({ [REFRESH]: [200, session({ access_token: 'nouveau' })] })
  await watch()
  storeSession({ ...EXPIRED, refresh_token: 'à renouveler' })
  expect(await accessToken()).toBe('nouveau')
})

test('un renouvellement refusé ferme la session', async () => {
  fakeServer({ [REFRESH]: [400, { code: 'refresh_token_not_found', message: '' }] })
  const users = await watch()
  storeSession({ ...EXPIRED, refresh_token: 'refusé' })
  expect(await accessToken()).toBeUndefined()
  expect(users.at(-1)).toBeNull()
})

test('une panne pendant le renouvellement est signalée, sans fermer la session', async () => {
  fakeServer({ [REFRESH]: [503, {}] })
  storeSession()
  const users = await watch()
  storeSession({ ...EXPIRED, refresh_token: 'en panne' })
  vi.useFakeTimers()
  const refusal = expect(accessToken()).rejects.toThrow('La connexion est impossible pour le moment.')
  await vi.advanceTimersByTimeAsync(30_000)
  await refusal
  expect(users).toEqual(['marie'])
})

test('la déconnexion vide la session, même si Supabase ne répond pas', async () => {
  fakeServer({ [SIGN_OUT]: [503, {}] })
  storeSession()
  const users = await watch()
  await signOut()
  expect(users).toEqual(['marie', null])
  expect(await accessToken()).toBeUndefined()
  expect(localStorage).toHaveLength(0)
})

test('un refus ne ferme que la session du jeton refusé', async () => {
  fakeServer({ [SIGN_OUT]: [204] })
  storeSession()
  const users = await watch()
  await endRefusedSession('ancien jeton')
  expect(users).toEqual(['marie'])
  await endRefusedSession('jeton')
  expect(users.at(-1)).toBeNull()
})

test.each([
  [400, 'E-mail ou mot de passe incorrect.'],
  [429, "Trop d'essais. Attendez quelques minutes."],
  [503, 'La connexion est impossible pour le moment. Vérifiez votre accès à internet.'],
])('une connexion refusée avec le code %i a son message', async (status, message) => {
  fakeServer({ [SIGN_IN]: [status, { message: 'Refused' }] })
  await watch()
  await expect(signIn('marie.dupont@entreprise.example', 'secret')).rejects.toThrow(message)
})

test('sans réseau, la connexion est impossible', async () => {
  fakeServer({})
  await watch()
  await expect(signIn('marie.dupont@entreprise.example', 'secret')).rejects.toThrow(
    'La connexion est impossible pour le moment. Vérifiez votre accès à internet.',
  )
})
