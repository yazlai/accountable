import { expect, test } from './fixtures.ts'

// ÉCHEC VOLONTAIRE, pour essayer l'export du rapport Playwright sur GitHub. Ne pas fusionner.
test('échec volontaire, parcours', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Titre qui n’existe pas')
})
