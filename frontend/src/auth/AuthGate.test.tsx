import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router'
import { beforeEach, expect, test } from 'vitest'
import { useContacts } from '../api/queries'
import { authConfig, contact, fakeServer, session, show, storeSession } from '../test/helpers'
import { AuthGate } from './AuthGate'
import { signOut } from './session'

const SIGN_IN = 'POST http://supabase.test/auth/v1/token?grant_type=password'
const SIGN_OUT = 'POST http://supabase.test/auth/v1/logout?scope=local'

function Page() {
  const names = useContacts().data?.map(({ name }) => name)
  return (
    <p>
      {useLocation().pathname} : {names ?? 'rien en mémoire'}
    </p>
  )
}

const open = (path = '/') =>
  show(
    <AuthGate>
      <Page />
    </AuthGate>,
    path,
  )

const signIn = async () => userEvent.type(await screen.findByLabelText('Mot de passe'), 'secret{Enter}')

beforeEach(() => localStorage.clear())

test('sans session, l’écran de connexion remplace la page, puis la page demandée s’affiche', async () => {
  fakeServer({
    'GET /config': [200, authConfig],
    'GET /contacts': [200, [contact(1, 'Hélène')]],
    [SIGN_IN]: [200, session()],
  })
  open('/contacts/7')
  expect(await screen.findByText('Se connecter')).toBeVisible()
  expect(screen.queryByText(/contacts/)).not.toBeInTheDocument()
  await signIn()
  expect(await screen.findByText('/contacts/7 : Hélène')).toBeVisible()
})

test('la déconnexion vide les données : la personne suivante n’en voit rien', async () => {
  const replies: Parameters<typeof fakeServer>[0] = {
    'GET /config': [200, authConfig],
    'GET /contacts': [200, [contact(1, 'Hélène')]],
    [SIGN_IN]: [200, session()],
    [SIGN_OUT]: [204],
  }
  fakeServer(replies)
  storeSession()
  open()
  expect(await screen.findByText('/ : Hélène')).toBeVisible()
  await act(signOut)
  expect(screen.queryByText(/Hélène/)).not.toBeInTheDocument()
  replies['GET /contacts'] = [503, {}]
  await signIn()
  expect(await screen.findByText('/ : rien en mémoire')).toBeVisible()
})

test('une session refusée par le serveur ramène à l’écran de connexion', async () => {
  fakeServer({ 'GET /config': [200, authConfig], 'GET /contacts': [401, { errors: {} }], [SIGN_OUT]: [204] })
  storeSession()
  open()
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeVisible()
})

test('un serveur injoignable à l’ouverture est signalé, avec un nouvel essai', async () => {
  fakeServer({})
  open()
  expect(await screen.findByRole('alert')).toHaveTextContent('Accountable ne répond pas.')
  fakeServer({ 'GET /config': [200, authConfig] })
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeVisible()
})
