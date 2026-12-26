import type { Session } from '@supabase/auth-js'
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import type { Config, Contact, Deal, Organization } from '../api/client'
import { createQueryClient } from '../api/queries'
import { SESSION_KEY } from '../auth/session'

export const organization = (id: number, name: string, fields: Partial<Organization> = {}): Organization => ({
  id,
  name,
  website: '',
  industry: '',
  notes: '',
  contact_count: 0,
  deal_count: 0,
  open_value_cents: 0,
  created_by: 'Marie Dupont',
  ...fields,
})

export const contact = (id: number, name: string, fields: Partial<Contact> = {}): Contact => ({
  id,
  name,
  email: '',
  phone: '',
  job_title: '',
  status: 'lead',
  organization: null,
  deal_count: 0,
  activity_count: 0,
  created_by: 'Marie Dupont',
  ...fields,
})

export const deal = (id: number, stage: Deal['stage'], fields: Partial<Deal> = {}): Deal => ({
  id,
  name: `Affaire ${id}`,
  stage,
  value_cents: 0,
  probability: 10,
  close_date: null,
  position: 0,
  lost_from_stage: null,
  organization: null,
  contact: null,
  activity_count: 0,
  is_overdue: false,
  created_by: 'Marie Dupont',
  ...fields,
})

export const authConfig: Config = {
  supabase_url: 'http://supabase.test',
  supabase_publishable_key: 'clé publiable',
}

/** Une session valable une heure, telle que Supabase la renvoie. */
export const session = (fields: Partial<Session> = {}): Session => ({
  access_token: 'jeton',
  refresh_token: 'renouvellement',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: 'marie',
    email: 'marie.dupont@entreprise.example',
    aud: 'authenticated',
    created_at: '2026-12-01T09:00:00Z',
    app_metadata: {},
    user_metadata: {},
  },
  ...fields,
})

/** La session que l'application trouve à son ouverture. */
export const storeSession = (fields?: Partial<Session>) =>
  localStorage.setItem(SESSION_KEY, JSON.stringify(session(fields)))

type Reply = [status: number, body?: unknown]

/** Remplace le serveur. Chaque clé est « MÉTHODE /adresse ». Renvoie la liste des écritures reçues. */
export function fakeServer(replies: Record<string, Reply>) {
  const writes: { request: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const request = `${init.method ?? 'GET'} ${url.replace('/api', '')}`
    if (init.body) writes.push({ request, body: JSON.parse(String(init.body)) })
    const reply = replies[request]
    if (!reply) throw new TypeError(`Pas de réponse prévue pour ${request}`)
    return new Response(reply[1] === undefined ? null : JSON.stringify(reply[1]), { status: reply[0] })
  })
  return writes
}

export function show(ui: ReactNode, path = '/') {
  const client = createQueryClient()
  // Un `wrapper`, pour que `rerender` garde le même contexte.
  return render(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
      </QueryClientProvider>
    ),
  })
}

export async function choose(label: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}
