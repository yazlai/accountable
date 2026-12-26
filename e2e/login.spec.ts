import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { MARIE, SIGNED_OUT, THEMES, chooseTheme, expectAccessible, names, signIn } from './helpers.ts'

test.use({ storageState: SIGNED_OUT })

const PATHS = [
  '/', '/organisations', '/organisations/3', '/contacts', '/contacts/1', '/affaires', '/affaires/7', '/pipeline',
  '/nimporte-quoi',
]

async function expectLoginScreen(page: Page, path: string) {
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page).toHaveTitle('Connexion · Accountable')
  await expect(page).toHaveURL(path)
}

async function submitWrongPassword(page: Page) {
  await page.getByLabel('E-mail').fill(MARIE.email)
  await page.getByLabel('Mot de passe').fill('mauvais')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('alert')).toHaveText('E-mail ou mot de passe incorrect.')
}

test('sans session, chaque adresse affiche la connexion et ne demande aucune donnée', async ({ page }) => {
  const requested = new Set<string>()
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/api/')) requested.add(pathname)
  })
  for (const path of PATHS) {
    await page.goto(path)
    await expectLoginScreen(page, path)
  }
  expect([...requested]).toEqual(['/api/config'])
})

test('un mauvais mot de passe est refusé, puis la page demandée s’affiche', async ({ page, allowStatus }) => {
  allowStatus(400)
  await page.goto('/contacts/1')
  await submitWrongPassword(page)
  await expectLoginScreen(page, '/contacts/1')
  await expect(page.getByLabel('E-mail')).toHaveValue(MARIE.email)

  await signIn(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Solène Aubry')
  await expect(page).toHaveURL('/contacts/1')
})

test('la session est conservée après un rafraîchissement et dans un nouvel onglet', async ({ page, context }) => {
  await page.goto('/contacts')
  await signIn(page)
  await page.reload()
  await expect(names(page)).toHaveCount(15)
  const tab = await context.newPage()
  await tab.goto('/organisations')
  await expect(names(tab)).toHaveCount(6)
})

test('une session refusée par le serveur ramène à la connexion, à la même adresse', async ({ page, allowStatus }) => {
  await page.goto('/contacts')
  await signIn(page)
  await expect(names(page)).toHaveCount(15)
  // La signature du jeton gardé par le navigateur ne correspond plus à son contenu.
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('accountable-session')!) as { access_token: string }
    session.access_token = session.access_token.replace(/[^.]+$/, 'A'.repeat(86))
    localStorage.setItem('accountable-session', JSON.stringify(session))
  })
  allowStatus(401)
  await page.reload()
  await expectLoginScreen(page, '/contacts')
  await page.reload()
  await expectLoginScreen(page, '/contacts')

  await signIn(page)
  await expect(names(page)).toHaveCount(15)
})

for (const theme of THEMES) {
  test(`l’écran de connexion est accessible, erreur comprise, en mode ${theme}`, async ({ page, allowStatus }) => {
    allowStatus(400)
    await page.goto('/')
    await chooseTheme(page, theme)
    await expectLoginScreen(page, '/')
    await expectAccessible(page, 'connexion')
    await submitWrongPassword(page)
    await expectAccessible(page, 'connexion refusée')
  })
}
