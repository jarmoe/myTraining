import { expect, test } from '@playwright/test'

test('make a routine, plan it for today and find it on I dag', async ({ page }) => {
  await page.goto('/#rutiner')
  await page.getByRole('button', { name: 'Ny rutine' }).click()
  await page.getByLabel('Navn').fill('Min økt')
  await page.getByRole('button', { name: 'Legg til øvelser' }).click()
  await page.getByRole('button', { name: /^Kettlebellsving/ }).click()
  await page.getByRole('button', { name: /^Planke/ }).click()
  await page.getByRole('button', { name: 'Ferdig' }).click()
  await expect(page.locator('.items > li')).toHaveCount(2)
  await page.getByRole('button', { name: 'Flytt Planke opp' }).click()
  await expect(page.locator('.items > li').first()).toContainText('Planke')

  await page.getByRole('button', { name: 'Rutiner' }).click()
  await page.locator('.week .now select').selectOption({ label: 'Min økt' })
  await page.getByRole('button', { name: 'I dag' }).click()
  await expect(page.locator('.hero h2')).toHaveText('Min økt')
})

test('a deleted routine can be brought back', async ({ page }) => {
  await page.goto('/#rutiner')
  await page.getByRole('button', { name: 'Kopier og endre' }).first().click()
  await page.getByRole('button', { name: 'Slett rutinen' }).click()
  await expect(page.getByText('Morgenstyrke (min)')).toHaveCount(0)
  await page.getByRole('button', { name: 'Angre' }).click()
  await expect(page.getByText('Morgenstyrke (min)').first()).toBeVisible()
})
