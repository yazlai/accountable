import { QueryClient, type QueryKey, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  type Activity,
  type ActivityInput,
  type Config,
  type Contact,
  type ContactInput,
  type ContactPage,
  type Deal,
  type DealInput,
  type DealPage,
  type DashboardData,
  type Me,
  type Organization,
  type OrganizationInput,
  type OrganizationPage,
  api,
} from './client'

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      // « always » : sans réseau, une demande échoue et le signale, au lieu d'attendre en silence.
      queries: { networkMode: 'always', retry: false, refetchOnWindowFocus: 'always' },
      mutations: { networkMode: 'always' },
    },
  })

type Kind = 'organizations' | 'contacts' | 'deals'

const list = <T>(kind: Kind) =>
  queryOptions({ queryKey: [kind], queryFn: ({ signal }) => api<T[]>('GET', `/${kind}`, undefined, signal) })
const page = <T>(kind: Kind, id: string) =>
  queryOptions({
    queryKey: [kind, id],
    queryFn: ({ signal }) => api<T>('GET', `/${kind}/${encodeURIComponent(id)}`, undefined, signal),
  })

// « static » : rien à recharger, ces réponses ne changent pas pendant une session.
export const useConfig = () =>
  useQuery({
    queryKey: ['config'],
    queryFn: ({ signal }) => api<Config>('GET', '/config', undefined, signal),
    staleTime: 'static',
  })

/** La personne connectée. */
export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: ({ signal }) => api<Me>('GET', '/me', undefined, signal),
    staleTime: 'static',
  })

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: ({ signal }) => api<DashboardData>('GET', '/dashboard', undefined, signal),
  })

export const dealsQuery = list<Deal>('deals')

export const useOrganizations = () => useQuery(list<Organization>('organizations'))
export const useOrganization = (id: string) => useQuery(page<OrganizationPage>('organizations', id))
export const useContacts = () => useQuery(list<Contact>('contacts'))
export const useContact = (id: string) => useQuery(page<ContactPage>('contacts', id))
export const useDeals = () => useQuery(dealsQuery)
export const useDeal = (id: string) => useQuery(page<DealPage>('deals', id))

/** Après une modification, tout ce qui est affiché est rechargé, et le reste le sera à son prochain affichage. */
export const reload = (client: QueryClient, except?: QueryKey) =>
  client.invalidateQueries({
    predicate: ({ queryKey }) => !except || JSON.stringify(queryKey) !== JSON.stringify(except),
  })

/** Création si `id` est absent, modification sinon. */
function useSave<Input, Result>(kind: Kind | 'activities') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: Partial<Input> }) =>
      id === undefined ? api<Result>('POST', `/${kind}`, input) : api<Result>('PATCH', `/${kind}/${id}`, input),
    onSuccess: () => void reload(client),
  })
}

export const useSaveOrganization = () => useSave<OrganizationInput, OrganizationPage>('organizations')
export const useSaveContact = () => useSave<ContactInput, ContactPage>('contacts')
export const useSaveDeal = () => useSave<DealInput, DealPage>('deals')
export const useSaveActivity = () => useSave<ActivityInput, Activity>('activities')

export function useDelete(kind: Kind | 'activities') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/${kind}/${id}`),
    // La page de l'enregistrement supprimé est encore ouverte : la recharger donnerait une erreur 404.
    onSuccess: (_result, id) => void reload(client, [kind, String(id)]),
  })
}
