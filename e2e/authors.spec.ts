import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { PAUL, SIGNED_OUT, choose, detail, dialog, inDays, save, signIn, timeline } from './helpers.ts'

const expectAddedBy = (page: Page, name: string) =>
  expect(page.getByRole('main')).toContainText(new RegExp(`Ajouté par\\s*${name}`))

async function add(page: Page, button: string, name: string) {
  await page.getByRole('button', { name: button, exact: true }).click()
  await dialog(page).getByLabel('Nom').fill(name)
  await save(page)
  await page.getByRole('link', { name, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
}

test('chaque ajout montre son auteur, sur sa page et dans les listes d’activités', async ({ page }) => {
  for (const [path, button, name] of [
    ['/organisations', 'Nouvelle organisation', 'Librairie Zénith'],
    ['/contacts', 'Nouveau contact', 'Zoé Laurent'],
    ['/affaires', 'Nouvelle affaire', 'Écrans de bureau'],
  ] as const) {
    await page.goto(path)
    await add(page, button, name)
    await expectAddedBy(page, 'Marie Dupont')
  }

  await page.getByRole('button', { name: 'Nouvelle activité' }).click()
  await dialog(page).getByLabel('Description').fill('Devis à préparer')
  await dialog(page).getByLabel('Date de relance (facultative)').fill(inDays(1))
  await save(page)
  await expect(timeline(page).first()).toContainText('Devis à préparer')
  await expect(timeline(page).first()).toContainText('Marie Dupont')

  await page.goto('/')
  for (const list of ['Relances', 'Activité récente']) {
    const items = page.getByRole('list', { name: list }).getByRole('listitem')
    await expect(items.filter({ hasText: 'Devis à préparer' })).toContainText('Marie Dupont')
    await expect(items.filter({ hasText: "Données d'exemple" })).not.toHaveCount(0)
  }
})

test("les données d'exemple nomment leur auteur", async ({ page }) => {
  for (const path of ['/organisations/3', '/contacts/1', '/affaires/7']) {
    await page.goto(path)
    await expectAddedBy(page, "Données d'exemple")
  }
})

test('un second compte modifie sans changer l’auteur, et signe le changement d’étape', async ({ page, browser }) => {
  await page.goto('/affaires')
  await add(page, 'Nouvelle affaire', 'Écrans de bureau')
  const address = page.url()

  const context = await browser.newContext({ storageState: SIGNED_OUT })
  const other = await context.newPage()
  await other.goto(address)
  await signIn(other, PAUL)
  await other.getByRole('button', { name: 'Modifier', exact: true }).click()
  await dialog(other).getByLabel('Valeur').fill('2000')
  await choose(other, 'Étape', 'Négociation')
  await save(other)
  await context.close()

  await page.reload()
  await expect(detail(page, 'Valeur')).toHaveText('2 000,00 €')
  await expectAddedBy(page, 'Marie Dupont')
  await expect(timeline(page).first()).toContainText('Passée de Nouvelle à Négociation')
  await expect(timeline(page).first()).toContainText('Paul Martin')
})
