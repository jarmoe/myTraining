import { expect, test } from '@playwright/test'

test('a workout survives a reload and is saved with Garmin details', async ({ page }) => {
  await page.goto('/#rutiner')
  await page.locator('article', { hasText: 'Kettlebell helkropp' }).getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('heading', { name: 'Markløft med kettlebell' })).toBeVisible()
  await page.getByRole('button', { name: 'Mindre reps' }).click()
  await page.waitForTimeout(550)
  await page.getByRole('button', { name: 'Sett ferdig' }).click()
  await expect(page.getByText('Pause', { exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByText('11 reps × 16 kg')).toBeVisible()
  await expect(page.getByText('Sett 2 av 2 · øvelse 1 av 7')).toBeVisible()

  await page.getByRole('button', { name: 'Avslutt', exact: true }).click()
  await page.getByRole('button', { name: /Avslutt nå og lagre/ }).click()
  await page.getByLabel('Snittpuls').fill('124')
  await page.getByLabel('Makspuls').fill('158')
  await page.getByRole('button', { name: 'Lagre økten' }).click()
  await expect(page.locator('.log')).toContainText('Kettlebell helkropp')
  await expect(page.locator('.log')).toContainText('puls 124')
  await expect(page.locator('.log')).toContainText('176 kg løftet')

  // Next time the app shows what was done.
  await page.goto('/#ovelse/kb-deadlift')
  await expect(page.locator('.facts')).toContainText('11 reps × 16 kg')
})

test('the rest ends by itself, also after the phone has slept', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#rutiner')
  await page.locator('article', { hasText: 'Kettlebell helkropp' }).getByRole('button', { name: 'Start' }).click()
  await page.clock.runFor(1000)
  await page.getByRole('button', { name: 'Sett ferdig' }).click()
  await expect(page.getByRole('timer')).toHaveText('1:15')
  await page.clock.fastForward(45_000)
  await expect(page.getByRole('timer')).toHaveText('0:30')
  await page.clock.fastForward(60_000)
  await expect(page.getByRole('button', { name: 'Sett ferdig' })).toBeVisible()
})

test('a double tap finishes one set only', async ({ page }) => {
  await page.goto('/#rutiner')
  await page.locator('article', { hasText: 'Kettlebell helkropp' }).getByRole('button', { name: 'Start' }).click()
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Sett ferdig' }).dblclick()
  await page.waitForTimeout(300)
  await expect(page.getByText('Pause', { exact: true })).toBeVisible()
  await expect(page.locator('progress')).toHaveAttribute('value', '1')
})

test('a hold with two sides counts down both', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#rutiner')
  await page.locator('article', { hasText: 'Kveldsmyk' }).getByRole('button', { name: 'Start' }).click()
  await page.getByRole('button', { name: 'Hopp over øvelsen' }).click()
  await page.getByRole('button', { name: 'Start første side' }).click()
  await page.clock.runFor(41_000)
  await page.getByRole('button', { name: 'Start andre side' }).click()
  await page.clock.runFor(41_000)
  await expect(page.getByText('40 sek', { exact: true })).toBeVisible()
})
