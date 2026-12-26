import { GoTrueClient, isAuthRetryableFetchError } from '@supabase/auth-js'
import type { Config } from '../api/client'

/** Dans le stockage local, partagé par les onglets : la session survit à un redémarrage. */
export const SESSION_KEY = 'accountable-session'

const UNAVAILABLE = 'La connexion est impossible pour le moment. Vérifiez votre accès à internet.'
const SIGN_IN_REFUSALS: Record<number, string> = {
  400: 'E-mail ou mot de passe incorrect.',
  429: "Trop d'essais. Attendez quelques minutes.",
}

let client: GoTrueClient | undefined

/**
 * Suit la personne connectée, ici ou dans un autre onglet : son identifiant, ou `null` sans session.
 * Renvoie de quoi arrêter le suivi.
 */
export function watchSession(config: Config, onUserChange: (userId: string | null) => void) {
  client ??= new GoTrueClient({
    url: new URL('/auth/v1', config.supabase_url).href,
    headers: { apikey: config.supabase_publishable_key },
    storageKey: SESSION_KEY,
    detectSessionInUrl: false,
  })
  const { data } = client.onAuthStateChange((_event, session) => onUserChange(session?.user.id ?? null))
  return () => data.subscription.unsubscribe()
}

/** Le jeton de la session, renouvelé au besoin. Une panne de Supabase est une erreur, pas une déconnexion. */
export async function accessToken(): Promise<string | undefined> {
  if (!client) return undefined
  const { data, error } = await client.getSession()
  if (isAuthRetryableFetchError(error)) throw new Error(UNAVAILABLE)
  return data.session?.access_token
}

export async function signIn(email: string, password: string) {
  const result = await client?.signInWithPassword({ email, password })
  if (result?.error) throw new Error(SIGN_IN_REFUSALS[result.error.status ?? 0] ?? UNAVAILABLE)
}

/** Sur cet appareil seulement. La session y est effacée même si Supabase ne répond pas. */
export async function signOut() {
  await client?.signOut({ scope: 'local' })
}

/** Le serveur a refusé ce jeton. Une réponse tardive ne doit pas fermer une session ouverte depuis. */
export async function endRefusedSession(token: string | undefined) {
  if ((await accessToken()) === token) await signOut()
}
