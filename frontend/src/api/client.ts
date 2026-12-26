import { accessToken, endRefusedSession } from '../auth/session'
import type { components } from './schema'

type Schemas = components['schemas']
export type Organization = Schemas['Organization']
export type OrganizationPage = Schemas['OrganizationPage']
export type OrganizationInput = Schemas['OrganizationCreate']
export type Contact = Schemas['Contact']
export type ContactPage = Schemas['ContactPage']
export type ContactInput = Schemas['ContactCreate']
export type ContactStatus = Contact['status']
export type Deal = Schemas['Deal']
export type DealPage = Schemas['DealPage']
export type DealInput = Schemas['DealCreate']
export type DealMove = Schemas['DealMove']
export type Stage = Schemas['Stage']
export type Activity = Schemas['Activity']
export type ActivityInput = Schemas['ActivityCreate']
export type DashboardData = Schemas['Dashboard']
export type RecordLink = Schemas['Link']
export type Config = Schemas['Config']
export type Me = Schemas['Me']

/** Une réponse d'erreur du backend : un message par champ, déjà en français. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly errors: Record<string, string>,
  ) {
    super(Object.values(errors)[0] ?? 'La demande a été refusée.')
  }
}

export class ServerUnreachable extends Error {
  constructor() {
    super("Accountable ne répond pas. Vérifiez qu'il est bien démarré, puis réessayez.")
  }
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404

function requestHeaders(token: string | undefined, body: unknown) {
  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  return headers
}

export async function api<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const token = await accessToken()
  let response: Response
  let content: unknown
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: requestHeaders(token, body),
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (response.status === 204) return undefined as T
    content = await response.json()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    // Pas de réponse, ou la réponse vide de Vite quand le backend est arrêté.
    throw new ServerUnreachable()
  }
  if (response.status === 401) void endRefusedSession(token)
  if (!response.ok) throw new ApiError(response.status, (content as { errors?: Record<string, string> }).errors ?? {})
  return content as T
}
