import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { dialog, names, SIGNED_OUT, signIn } from './helpers.ts'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'

const toDark = (page: Page) => page.getByRole('button', { name: 'Mode sombre' })
const toLight = (page: Page) => page.getByRole('button', { name: 'Mode clair' })
const style = (target: Locator, property: string) =>
  target.first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property)

async function expectDark(page: Page) {
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE)
  await expect(toLight(page)).toBeVisible()
}
async function expectLight(page: Page) {
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_PAGE)
  await expect(toDark(page)).toBeVisible()
}

test('le bouton change le mode, et le choix est conservé', async ({ page, context }) => {
  await page.goto('/')
  await expectLight(page)
  await toDark(page).click()
  await expectDark(page)
  await page.reload()
  await expectDark(page)
  await page.getByRole('link', { name: 'Contacts' }).click()
  await expect(names(page)).toHaveCount(15)
  await expectDark(page)
  const tab = await context.newPage()
  await tab.goto('/pipeline')
  await expectDark(tab)

  await toLight(page).click()
  await expectLight(page)
  await page.reload()
  await expectLight(page)
})

test('le mode clair est le mode par défaut, même si l’appareil demande le sombre', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expectLight(page)
})

test('la page est sombre avant même le démarrage de l’application', async ({ page }) => {
  await page.goto('/')
  await toDark(page).click()
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/assets/*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.reload({ waitUntil: 'commit' })
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE)
  await expect(page.locator('#root')).toBeEmpty()
  release()
  await expectDark(page)
})

test.describe('sans stockage', () => {
  // La session vit dans le stockage : elle ne peut pas être reprise, la connexion passe par le formulaire.
  test.use({ storageState: SIGNED_OUT })

  test('l’application démarre en mode clair et le bouton fonctionne', async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('Stockage refusé', 'SecurityError')
        },
      }),
    )
    await page.goto('/')
    await signIn(page)
    await expectLight(page)
    await toDark(page).click()
    await expectDark(page)
    await page.getByRole('link', { name: 'Contacts' }).click()
    await expect(names(page)).toHaveCount(15)
  })
})

test('une recherche en cours reste en place', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('searchbox').fill('solène aubry')
  await expect(names(page)).toHaveText(['Solène Aubry'])
  await toDark(page).click()
  await expectDark(page)
  await expect(page.getByRole('searchbox')).toHaveValue('solène aubry')
  await expect(names(page)).toHaveText(['Solène Aubry'])
})

test('les graphiques, les fenêtres et les champs de date suivent le mode', async ({ page }) => {
  const readStyles = async () => {
    await page.getByRole('button', { name: 'Nouvelle affaire' }).click()
    const styles = {
      line: await style(page.locator('.recharts-line-curve'), 'stroke'),
      bars: await style(page.locator('.recharts-bar-rectangle path'), 'fill'),
      window: await style(dialog(page), 'background-color'),
      dateField: await style(dialog(page).getByLabel('Conclusion prévue'), 'color-scheme'),
    }
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    return styles
  }
  await page.goto('/')
  await expect(page.locator('.recharts-bar-rectangle path').first()).toBeVisible()
  const light = await readStyles()
  await toDark(page).click()
  const dark = await readStyles()
  for (const element of Object.keys(light) as (keyof typeof light)[]) {
    expect(dark[element], element).not.toBe(light[element])
  }
  expect(dark.dateField).toBe('dark')
})
