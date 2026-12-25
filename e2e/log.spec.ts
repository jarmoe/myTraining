import { expect, test } from '@playwright/test'

test('log a spinning session and a weight with a comma', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sykkeltur' }).click()
  await page.getByLabel('Varighet').fill('50')
  await page.getByLabel('Snittpuls').fill('142')
  await page.getByLabel('Kalorier').fill('520')
  await page.getByLabel('Snitteffekt').fill('165')
  await page.getByRole('button', { name: 'Lagre økten' }).click()
  await expect(page.locator('.log')).toContainText('Spinning')

  await page.getByRole('button', { name: 'Ny måling' }).click()
  await page.getByLabel('Vekt', { exact: true }).fill('82,4')
  await page.getByRole('button', { name: 'Mangler til tærne' }).click()
  await page.getByLabel('Avstand').fill('5')
  await page.getByLabel('Snitt fra 20-minutterstest').fill('200')
  await page.getByRole('button', { name: /Bruk 190 watt/ }).click()
  await page.getByRole('button', { name: 'Lagre målingen' }).click()
  await expect(page.locator('.log')).toContainText('82,4 kg')
  await expect(page.locator('.log')).toContainText('5 cm til tærne')
  await expect(page.locator('.log')).toContainText('FTP 190 watt')
})

test('mistakes are pointed out and nothing is saved', async ({ page }) => {
  await page.goto('/#okt/ny/spinning')
  await page.getByLabel('Varighet').fill('femti')
  await page.getByLabel('Snittpuls').fill('150')
  await page.getByLabel('Makspuls').fill('120')
  await page.getByRole('button', { name: 'Lagre økten' }).click()
  await expect(page.getByText('Skriv et tall')).toBeVisible()
  await expect(page.getByText('Kan ikke være lavere enn snittpulsen')).toBeVisible()
  await page.goto('/#logg')
  await expect(page.getByText('Her kommer øktene')).toBeVisible()
})

test('sets can be added by hand and counted on both sides', async ({ page }) => {
  await page.goto('/#okt/ny/home')
  await page.getByLabel('Varighet').fill('10')
  await page.getByLabel('Legg til sett').selectOption({ label: 'Enarms roing med kettlebell' })
  await page.getByRole('button', { name: 'Lagre økten' }).click()
  await expect(page.locator('.log')).toContainText('320 kg løftet')
})
