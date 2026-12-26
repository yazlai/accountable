import { QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode, useEffect, useState } from 'react'
import type { Config } from '../api/client'
import { createQueryClient, useConfig } from '../api/queries'
import { Loading, QueryView } from '../components/states'
import { LoginPage } from './LoginPage'
import { watchSession } from './session'

/** L'application, ou l'écran de connexion à la même adresse (spec 1.9). */
export function AuthGate({ children }: { children: ReactNode }) {
  return <QueryView query={useConfig()}>{(config) => <Session config={config}>{children}</Session>}</QueryView>
}

function Session({ config, children }: { config: Config; children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>()
  useEffect(() => watchSession(config, setUserId), [config])
  if (userId === undefined) return <Loading />
  if (userId === null) return <LoginPage />
  return <UserData key={userId}>{children}</UserData>
}

/** Les données en mémoire appartiennent à une session : elles disparaissent avec elle. */
function UserData({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
