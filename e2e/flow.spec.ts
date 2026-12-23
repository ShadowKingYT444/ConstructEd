import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const write = async (page: Page, ...lines: string[]) => {
  for (const text of lines) {
    await page.getByLabel('Write a line of working').fill(text)
    await page.keyboard.press('Enter')
  }
}
const day = (page: Page, days: number) => page.evaluate((n) => { const d = new Date(Date.now() + n * 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }, days)

test('Back, Forward and reload go where they go on any website', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Solve for x', exact: true }).click()
  await write(page, '3x - 12 = x + 6')
  await page.getByRole('button', { name: 'New problem' }).first().click()
  await page.getByText(/^All \d+ kinds of problem/).click()
  await page.getByRole('button', { name: 'Factor', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Factor' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Factor' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'What are you working on?' })).toBeVisible()
  await page.goBack()
  await expect(page.locator('.line.you').first()).toContainText('3x')
  await page.goForward()
  await expect(page.getByRole('heading', { name: 'What are you working on?' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep going' }).click()
  await expect(page.locator('.line.you').first()).toContainText('3x')
})

test('a worksheet is still there after a reload, and one problem leads to the next', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Add a file or photo').setInputFiles('e2e/files/sheet.docx')
  await expect(page.getByText('0 of 4 finished')).toBeVisible()
  await page.reload()
  await expect(page.getByText('0 of 4 finished')).toBeVisible()
  await page.locator('.sheet-of .found button').first().click()
  await write(page, '2x = 8', 'x = 4')
  await page.getByRole('button', { name: 'Next on your worksheet' }).click()
  await expect(page.getByRole('heading', { name: 'Solve a quadratic' })).toBeVisible()
})

test('a study guide ticks its own topics, and a missed question says why and leads to the next one', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /^Threads/ }).click()
  await page.getByRole('button', { name: 'Exam prep', exact: true }).click()
  await page.getByLabel('Add a study guide').setInputFiles('e2e/files/sheet.docx')
  await expect(page.getByText('so I ticked Solve for x, Solve a quadratic')).toBeVisible()
  await expect(page.getByLabel('Solve a quadratic')).toBeChecked()
  await page.getByLabel('Date').fill(await day(page, 3))
  await page.getByRole('button', { name: 'Make my plan' }).click()
  await page.getByRole('button', { name: '6 questions' }).click()
  for (const box of await page.getByLabel('Answer').all()) {
    const at = (await box.boundingBox())!
    expect(at.x + at.width).toBeLessThanOrEqual(390)
    await box.fill('x = 999')
  }
  await page.getByRole('button', { name: 'Hand it in' }).click()
  await expect(page.locator('.verdict .fine')).toHaveCount(6)
  await expect(page.locator('.verdict .fine').first()).toContainText('999')
  await page.getByRole('button', { name: 'Work through it' }).first().click()
  await expect(page.getByLabel('Write a line of working')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: '0 of 6 right' })).toBeVisible()
})
