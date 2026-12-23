import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const start = async (page: Page, text: string) => {
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.getByLabel('Type or paste a problem').fill(text)
  await page.keyboard.press('Enter')
}
const write = async (page: Page, ...lines: string[]) => {
  for (const text of lines) {
    await page.getByLabel('Write a line of working').fill(text)
    await page.keyboard.press('Enter')
  }
}

test('threads can be found, named, pinned, deleted and brought back', async ({ page }) => {
  await page.goto('/')
  await start(page, '4(x + 3) = 2x + 20')
  await write(page, '4x + 12 = 2x + 20')
  await start(page, 'x^2 - 7x + 12 = 0')
  await write(page, '(x - 3)(x - 4) = 0')
  const threads = page.locator('.thread')
  await expect(threads).toHaveCount(2)
  await expect(threads.first()).toContainText('x² − 7x + 12 = 0')

  await threads.nth(1).hover()
  await threads.nth(1).getByRole('button', { name: /^Options/ }).click()
  await page.getByRole('menuitem', { name: 'Rename' }).click()
  await page.getByLabel('Name of this thread').fill('Quiz on Friday')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Options for Quiz on Friday' }).click()
  await page.getByRole('menuitem', { name: 'Pin to top' }).click()
  await expect(threads.first()).toContainText('Quiz on Friday')
  await expect(page.getByRole('heading', { name: 'Pinned' })).toBeVisible()

  await page.getByLabel('Search your threads').fill('4x + 12')
  await expect(threads).toHaveCount(1)
  await page.getByLabel('Search your threads').fill('')

  await page.getByRole('button', { name: 'Options for Quiz on Friday' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await expect(threads).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(threads).toHaveCount(2)
  await expect(threads.first()).toContainText('Quiz on Friday')
  await page.reload()
  await expect(threads.first()).toContainText('Quiz on Friday')
})

test('a Word worksheet with real equations goes on the shelf', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.getByLabel('Add a file or photo').setInputFiles('e2e/files/sheet.docx')
  await expect(page.getByText('sheet.docx')).toBeVisible()
  await expect(page.getByText('0 of 4 finished')).toBeVisible()
  await page.getByRole('button', { name: /2x²\s*=\s*18/ }).click()
  await expect(page.getByLabel('Write a line of working')).toBeVisible()
})

for (const file of ['photo.png', 'scan.pdf'])
  test(`${file}: the words in a picture are read in the browser and can be corrected`, async ({ page }) => {
    const outside: string[] = []
    page.on('request', (r) => !/^(http:\/\/(127\.0\.0\.1|localhost)|blob:|data:)/.test(r.url()) && outside.push(r.url()))
    await page.goto('/')
    await page.getByRole('button', { name: 'New problem', exact: true }).click()
    await page.getByLabel('Add a file or photo').setInputFiles(`e2e/files/${file}`)
    await expect(page.getByText('Here’s what I read.')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByLabel('Type or paste a problem')).toHaveValue(/x² - 7x \+\s?12\s?=\s?0/)
    await page.getByRole('button', { name: 'Use these 5 problems' }).click()
    await expect(page.getByText('0 of 5 finished')).toBeVisible()
    expect(outside).toEqual([])
  })

test('a file can be dropped on any page, and one that cannot be opened says so', async ({ page }) => {
  await page.goto('/')
  const drop = (name: string, text: string) => page.evaluate(([name, text]) => {
    const data = new DataTransfer()
    data.items.add(new File([text], name, { type: name.endsWith('.txt') ? 'text/plain' : 'application/zip' }))
    document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }))
  }, [name, text])
  await drop('notes.zip', 'nothing')
  await expect(page.getByRole('alert')).toContainText('PDF, Word, text files and photos')
  await drop('homework.txt', '1) 3x + 5 = 20\n2) 2x - 7 = 9')
  await expect(page.getByText('0 of 2 finished')).toBeVisible()
})
