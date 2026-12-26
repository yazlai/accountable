import AxeBuilder from '@axe-core/playwright'
import { type Locator, type Page, expect } from '@playwright/test'

import { MARIE } from '../scripts/fake-auth.mjs'

/** Les deux comptes fictifs, et une session vide pour les tests qui partent de l'écran de connexion. */
export { MARIE, PAUL } from '../scripts/fake-auth.mjs'
export const SIGNED_OUT = { cookies: [], origins: [] }

export const THEMES = ['clair', 'sombre'] as const

/** Se connecte par le formulaire, sur la page déjà ouverte, et attend l'application. */
export async function signIn(page: Page, { email, password } = MARIE) {
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Mot de passe').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible()
}

/** Choisit le thème par le stockage du navigateur, sans dépendre du menu, puis recharge la page. */
export async function chooseTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.evaluate((value) => localStorage.setItem('accountable-theme', value), theme === 'sombre' ? 'dark' : 'light')
  await page.reload()
  await expect(page.locator('html[data-theme="dark"]')).toHaveCount(theme === 'sombre' ? 1 : 0)
}

/** Aucun défaut d'accessibilité, contrastes compris, sur la page telle qu'elle est affichée. */
export async function expectAccessible(page: Page, where: string, ignoredRules: string[] = []) {
  const { violations } = await new AxeBuilder({ page }).disableRules(ignoredRules).analyze()
  const summary = violations.map(({ id, nodes }) => `${id} : ${nodes.map((node) => node.target).join(' | ')}`)
  expect(summary, where).toEqual([])
}

const PARIS_DAY = new Intl.DateTimeFormat('fr-CA', {
  timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
})

/** Une date par rapport à aujourd'hui à Paris, « 2026-12-23 ». */
export function inDays(days: number): string {
  const date = new Date(`${PARIS_DAY.format(new Date())}T00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** « 2026-12-23 » → « 23/12/2026 » */
export const french = (iso: string) => iso.split('-').reverse().join('/')

/** La ligne d'un tableau dont le nom est exactement `name`. */
export const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })

/** Les noms affichés dans le tableau, dans l'ordre. */
export const names = (page: Page) => page.locator('.data-table tbody td:first-child')

export const dialog = (page: Page) => page.getByRole('dialog')

export async function choose(page: Page, label: string, option: string) {
  await dialog(page).getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

export async function save(page: Page) {
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page)).toBeHidden()
}

/** Supprime après avoir vérifié la conséquence annoncée. */
export async function confirmDeletion(page: Page, title: string, consequence: string) {
  const confirmation = page.getByRole('alertdialog', { name: title })
  await expect(confirmation).toContainText(consequence)
  await confirmation.getByRole('button', { name: 'Supprimer' }).click()
  await expect(confirmation).toBeHidden()
}

/** La valeur d'un champ sur la page d'un enregistrement. */
export const detail = (page: Page, label: string): Locator =>
  page.locator('.details > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd')

export const timeline = (page: Page) => page.getByRole('list', { name: 'Chronologie' }).getByRole('listitem')

export const section = (page: Page, title: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
