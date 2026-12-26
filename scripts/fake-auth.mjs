// Faux Supabase Auth, pour les tests de bout en bout et la démonstration.
// Il répond à ce que demandent @supabase/auth-js et le backend, avec des comptes fictifs et une clé créée au démarrage.
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import { createServer } from 'node:http'
import { json } from 'node:stream/consumers'

/** Fictive, comme les comptes : rien d'autre que ce serveur ne l'accepte. */
export const PUBLISHABLE_KEY = 'cle-publiable-fictive'
export const MARIE = { email: 'marie.dupont@entreprise.example', password: 'fictif-marie' }
export const PAUL = { email: 'paul.martin@entreprise.example', password: 'fictif-paul' }

const ACCOUNTS = [MARIE, PAUL]
const TOKEN_LIFETIME = 3600
const API_VERSION = { 'x-supabase-api-version': '2024-01-01' }

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const refuse = (status, code, message) => ({ status, body: { code, message } })

function createSigner() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const kid = randomUUID()
  return {
    publicKeys: { keys: [{ ...publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig', key_ops: ['verify'] }] },
    signToken(claims) {
      const content = `${encode({ alg: 'ES256', kid, typ: 'JWT' })}.${encode(claims)}`
      const signature = sign('sha256', Buffer.from(content), { key: privateKey, dsaEncoding: 'ieee-p1363' })
      return `${content}.${signature.toString('base64url')}`
    },
  }
}

/** Les réponses du serveur, une par adresse. `issuer` est l'adresse que le backend exige dans chaque jeton. */
function createRoutes(issuer) {
  const { publicKeys, signToken } = createSigner()
  const users = ACCOUNTS.map(({ email, password }) => ({ id: randomUUID(), email, password }))
  /** Les sessions ouvertes, par jeton de renouvellement. */
  const sessions = new Map()

  function answerWithSession(refreshToken) {
    const { id: sessionId, user } = sessions.get(refreshToken)
    const now = Math.floor(Date.now() / 1000)
    const identity = { email: user.email, role: 'authenticated', aud: 'authenticated' }
    const claims = { ...identity, iss: issuer, sub: user.id, session_id: sessionId, iat: now, exp: now + TOKEN_LIFETIME }
    return {
      status: 200,
      body: {
        access_token: signToken(claims),
        token_type: 'bearer',
        expires_in: TOKEN_LIFETIME,
        expires_at: claims.exp,
        refresh_token: refreshToken,
        user: { ...identity, id: user.id },
      },
    }
  }

  function signIn({ email, password }) {
    const user = users.find((known) => known.email === email && known.password === password)
    if (!user) return refuse(400, 'invalid_credentials', 'Invalid login credentials')
    const refreshToken = randomUUID()
    sessions.set(refreshToken, { id: randomUUID(), user })
    return answerWithSession(refreshToken)
  }

  function renew({ refresh_token: refreshToken }) {
    if (!sessions.has(refreshToken)) return refuse(400, 'refresh_token_not_found', 'Invalid Refresh Token')
    return answerWithSession(refreshToken)
  }

  function signOut(_body, authorization = '') {
    const [, claims = ''] = authorization.split('.')
    const { session_id: sessionId } = JSON.parse(Buffer.from(claims, 'base64url').toString() || '{}')
    for (const [refreshToken, { id }] of sessions) if (id === sessionId) sessions.delete(refreshToken)
    return { status: 204 }
  }

  return {
    'GET /auth/v1/.well-known/jwks.json': () => ({ status: 200, body: publicKeys }),
    'POST /auth/v1/token?grant_type=password': signIn,
    'POST /auth/v1/token?grant_type=refresh_token': renew,
    'POST /auth/v1/logout?scope=local': signOut,
  }
}

async function answer(routes, request) {
  if (request.method === 'OPTIONS') return { status: 204 }
  const route = routes[`${request.method} ${request.url}`]
  if (!route) return refuse(404, 'not_found', 'Not found')
  if (request.method === 'GET') return route()
  if (request.headers.apikey !== PUBLISHABLE_KEY) return refuse(401, 'invalid_api_key', 'Invalid API key')
  // La déconnexion n'envoie pas de contenu.
  const body = request.headers['content-length'] === '0' ? {} : await json(request)
  return route(body, request.headers.authorization)
}

/** Le navigateur vient d'un autre port : sans ces en-têtes, il refuserait les réponses. */
const corsHeaders = (request) => ({
  'access-control-allow-origin': request.headers.origin ?? '*',
  'access-control-allow-methods': 'GET, POST',
  'access-control-allow-headers': request.headers['access-control-request-headers'] ?? '*',
  'access-control-expose-headers': Object.keys(API_VERSION).join(),
})

/** Démarre le serveur sur un port libre. `url` est à donner à l'application dans SUPABASE_URL. */
export async function startFakeAuth() {
  let routes
  const server = createServer(async (request, response) => {
    const { status, body } = await answer(routes, request)
    response.writeHead(status, { ...corsHeaders(request), ...API_VERSION, 'content-type': 'application/json' })
    response.end(body && JSON.stringify(body))
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const url = `http://127.0.0.1:${server.address().port}`
  routes = createRoutes(`${url}/auth/v1`)
  return {
    url,
    async stop() {
      server.closeAllConnections()
      await new Promise((resolve) => server.close(resolve))
    },
  }
}
