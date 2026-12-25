import { expect, test } from '@playwright/test'

test('opens without a network after the first visit', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'I dag', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Øvelser' }).click()
  await expect(page.getByText('Kettlebellsving')).toBeVisible()
})

test('a backup can be saved and loaded, and a foreign file is refused', async ({ page }) => {
  await page.goto('/#maling/ny')
  await page.getByLabel('Vekt', { exact: true }).fill('81,5')
  await page.getByRole('button', { name: 'Lagre målingen' }).click()
  await expect(page.locator('.log')).toContainText('81,5 kg')
  await page.goto('/#innstillinger')
  await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }) })
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Lagre sikkerhetskopi' }).click()
  const file = await (await download).path()

  const input = page.locator('input[type=file]')
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('ikke en sikkerhetskopi')
  await input.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(file) })
  await expect(page.getByText('0 økter, 1 måling og')).toBeVisible()
  await page.getByRole('button', { name: 'Erstatt alt' }).click()
  await expect(page.getByText('Alt er hentet inn')).toBeVisible()
  await page.goto('/#logg')
  await expect(page.locator('.log')).toContainText('81,5 kg')
})
