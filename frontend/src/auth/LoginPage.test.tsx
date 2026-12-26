import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { LoginPage } from './LoginPage'
import { signIn } from './session'

vi.mock('./session', () => ({ signIn: vi.fn() }))

const email = () => screen.getByRole('textbox', { name: 'E-mail' })
const password = () => screen.getByLabelText('Mot de passe')
const button = () => screen.getByRole('button', { name: 'Se connecter' })

beforeEach(() => {
  vi.mocked(signIn).mockReset()
  render(<LoginPage />)
})

test('le titre et les champs sont nommés, et le navigateur peut les remplir', () => {
  expect(document.title).toBe('Connexion · Accountable')
  expect(screen.getByRole('heading', { level: 1, name: 'Accountable' })).toBeVisible()
  expect(email()).toHaveAttribute('autocomplete', 'username')
  expect(password()).toHaveAttribute('autocomplete', 'current-password')
  expect(password()).toHaveAttribute('type', 'password')
})

test('la touche Entrée envoie l’e-mail sans espaces et le mot de passe tel quel', async () => {
  await userEvent.type(email(), ' marie.dupont@entreprise.example ')
  await userEvent.type(password(), ' secret {Enter}')
  expect(signIn).toHaveBeenCalledExactlyOnceWith('marie.dupont@entreprise.example', ' secret ')
})

test('une erreur s’affiche, garde l’e-mail et permet un nouvel essai', async () => {
  vi.mocked(signIn).mockRejectedValueOnce(new Error('E-mail ou mot de passe incorrect.'))
  await userEvent.type(email(), 'marie.dupont@entreprise.example')
  await userEvent.type(password(), 'faux{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou mot de passe incorrect.')
  expect(email()).toHaveValue('marie.dupont@entreprise.example')
  expect(password()).toHaveFocus()
  await userEvent.click(button())
  expect(signIn).toHaveBeenCalledTimes(2)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('un second envoi est ignoré tant que le premier n’a pas répondu', async () => {
  vi.mocked(signIn).mockReturnValue(new Promise(() => {}))
  await userEvent.type(password(), 'secret{Enter}{Enter}')
  expect(button()).toBeDisabled()
  await userEvent.click(button())
  expect(signIn).toHaveBeenCalledOnce()
})
