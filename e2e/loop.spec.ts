import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Reads the triangle off the screen and draws from the shared corner to a point along the far side. */
async function draw(page: Page, along = 0.5, touch = false) {
  const svg = page.locator('.figure').first()
  await svg.scrollIntoViewIfNeeded()
  const [from, to] = await svg.evaluate((el, k) => {
    const n = el.querySelector('.fig-line')!.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number)
    const r = el.getBoundingClientRect()
    const at = (x: number, y: number) => [r.left + (x * r.width) / 460, r.top + (y * r.height) / 340]
    return [at(n[0], n[1]), at(n[2] + (n[4] - n[2]) * k, n[3] + (n[5] - n[3]) * k)]
  }, along)
  if (touch) {
    await page.mouse.click(from[0], from[1])
    await page.mouse.click(to[0], to[1])
    return
  }
  await page.mouse.move(from[0], from[1])
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / 10 + Math.sin(i), from[1] + ((to[1] - from[1]) * i) / 10)
  await page.mouse.up()
}
const write = async (page: Page, text: string) => {
  await page.getByLabel('Write a line of working').fill(text)
  await page.keyboard.press('Enter')
}
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

/** Someone new lands on the start screen, and picks the triangle from the list. */
const first = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Area of a triangle', exact: true }).click()
}
/** On a phone the loan card is in the drawer with the threads. */
const card = async (page: Page) => {
  const drawer = page.getByRole('button', { name: /^Threads/ })
  if (await drawer.isVisible()) await drawer.click()
  await page.getByRole('button', { name: /^Loan card/ }).click()
}

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`${width}px: own work, help on one step, lose it, retry it on a new problem`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height })
    await first(page)
    await fits(page)
    await draw(page, 0.5, width < 500)
    await expect(page.locator('.line.you').first()).toContainText('Draw the height')
    await page.getByRole('button', { name: /Write it for me/ }).click()
    await write(page, 'h = 15')
    await expect(page.locator('.note.bad')).toBeVisible()
    await write(page, 'h = 12')
    await write(page, 'A = 1/2 * 10 * 12 = 60')
    await expect(page.getByRole('heading', { name: '3 of 4 steps are yours' })).toBeVisible()

    await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
    await expect(page.locator('.line.gone')).toHaveCount(1)
    await expect(page.locator('.line.falls')).toHaveCount(2)
    await expect(page.getByRole('heading', { name: 'Without the help, 1 of 4 steps is left' })).toBeVisible()
    await fits(page)

    await page.getByRole('button', { name: 'Do line 2 alone' }).click()
    await expect(page.getByRole('heading', { name: 'On your own' })).toBeVisible()
    await expect(page.locator('.exam').getByRole('button', { name: /borrow|idea|for me|ask/i })).toHaveCount(0)
    const [side, base] = (await page.locator('.prompt').innerText()).match(/\d+/g)!.map(Number)
    expect([side, base]).not.toEqual([13, 10])
    await page.getByLabel('Your line').fill(`h^2 + ${base}^2 = ${side}^2`)
    await page.getByRole('button', { name: 'Hand it in' }).click()
    await expect(page.getByText('Still borrowed.')).toContainText('Still borrowed')
    await page.getByRole('button', { name: 'Try another one' }).click()
    const [s, b] = (await page.locator('.prompt').innerText()).match(/\d+/g)!.map(Number)
    await page.getByLabel('Your line').fill(`h^2 + ${b / 2}^2 = ${s}^2`)
    await page.getByRole('button', { name: 'Hand it in' }).click()
    await expect(page.getByText('Paid back')).toBeVisible()
    await fits(page)
    await page.getByRole('button', { name: 'Tape it into my page' }).click()
    await expect(page.locator('.line.paid .slip')).toContainText('New problem')
    await expect(page.locator('.line.falls')).toHaveCount(0)

    await page.reload()
    await card(page)
    await expect(page.locator('.tries')).toHaveText('✗✓')
    await expect(page.getByText('0 of 1')).toBeVisible()
    await fits(page)
    expect(errors).toEqual([])
  })
}

test('a borrowed line on the figure is paid back by drawing, and a slanted line is refused', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: /Draw it for me/ }).click()
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await page.getByRole('button', { name: 'Do line 1 alone' }).click()
  await draw(page, 0.22)
  await expect(page.locator('.result')).toContainText('What angle does area need?')
  await page.getByRole('button', { name: 'Try another one' }).click()
  await draw(page)
  await expect(page.getByText('Paid back')).toBeVisible()
})

test('small talk borrows nothing, and the Moon question gets the Moon', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem' }).click()
  await page.getByRole('button', { name: /Time in the air/ }).click()
  const ask = async (text: string) => {
    await page.getByLabel('Ask about this page').fill(text)
    await page.getByRole('button', { name: 'Ask', exact: true }).click()
  }
  await ask('ok thanks')
  await expect(page.locator('.reply')).toHaveText('You’re welcome!')
  await ask('what happens on the moon?')
  await expect(page.locator('.reply')).toContainText('g is 1.62')
  await expect(page.locator('.card-tab b')).toHaveCount(0)
})

test('a wrong line in a pasted answer is caught, the rest is borrowed, and a tutor link opens the same page', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await first(page)
  await page.getByText('Got help somewhere else?').click()
  await page.getByRole('button', { name: /Paste an answer/ }).click()
  await page.getByLabel('The answer you were given').fill('Draw the altitude.\nh^2 + 5^2 = 13^2\nh = 12\nA = 1/2 * 13 * 12 = 78')
  await expect(page.locator('.pasted .wrong')).toHaveCount(1)
  await page.getByRole('button', { name: /Leave out 1 wrong line/ }).click()
  await expect(page.locator('.line.lent')).toHaveCount(3)
  await card(page)
  await page.getByRole('button', { name: /Copy a tutor link/ }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  const tutor = await context.newPage()
  await tutor.goto(link)
  await expect(tutor.locator('.line.lent')).toHaveCount(3)
  await expect(tutor.getByLabel('Write a line of working')).toHaveCount(0)
})

test('a paid step comes back the next day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T18:00:00') })
  await first(page)
  await page.getByRole('button', { name: /Draw it for me/ }).click()
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await page.getByRole('button', { name: 'Do line 1 alone' }).click()
  await draw(page)
  await page.getByRole('button', { name: 'Tape it into my page' }).click()
  await page.clock.setFixedTime(new Date('2026-12-24T18:30:00'))
  await page.reload()
  await expect(page.locator('.card-tab b')).toHaveText('1')
  await card(page)
  await page.getByRole('button', { name: 'Check again' }).click()
  // It comes back in another setting, so the same words cannot give the step away.
  await expect(page.getByText('a new story')).toBeVisible()
  await expect(page.locator('.exam .prompt')).toContainText(/sail|flag/)
  await draw(page)
  await expect(page.getByText('Paid back')).toBeVisible()
})

test('the figure can be drawn on with the keyboard alone', async ({ page }) => {
  await first(page)
  await page.locator('.figure').focus()
  // From the middle of the figure to the top corner, then straight down to the base.
  const [x, top, base] = await page.locator('.figure').evaluate((el) => el.querySelector('.fig-line')!.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number).filter((_, i) => i < 4 && i !== 2))
  expect(x).toBeCloseTo(230, 0)
  for (let i = 0; i < Math.round((170 - top) / 10); i++) await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  for (let i = 0; i < Math.round((base - top) / 10); i++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('.line.you').first()).toContainText('Draw the height')
})

test('the example falls apart in one tap, says what it is, and leaves the loan card empty', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'See it on an example' }).click()
  await expect(page.getByText('Here’s an example.')).toBeVisible()
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await expect(page.locator('.line.falls')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'Without the help, nothing is left' })).toBeVisible()
  // The visitor pays the example back with their own line, on new numbers.
  await page.getByRole('button', { name: 'Do line 1 alone' }).click()
  // The numbers are random, so only the bracket is taken apart and the other side is copied.
  const sides = (await page.locator('.exam .prompt').innerText()).replace(/^Solve /, '').split(' = ')
  const open = (t: string) => t.replace(/^(\d+)\((?:(\d*)x ([+−]) (\d+)|(\d+) \+ x)\)$/, (_, k, m, sign, d, e) => (e ? `${k * e} + ${k}x` : `${k * (m || 1)}x ${sign} ${k * d}`))
  await page.getByLabel('Your line').fill(sides.map(open).join(' = '))
  await page.keyboard.press('Enter')
  await expect(page.locator('.stamp')).toContainText('Paid back')
  await page.getByRole('button', { name: 'Tape it into my page' }).click()
  await expect(page.getByText('That’s the whole idea.')).toBeVisible()
  await page.getByRole('button', { name: 'Now let me try' }).click()
  await expect(page.locator('.line.you.now')).toBeVisible()
  await expect(page.locator('.card-tab b')).toHaveCount(0)
})

test('a line pasted into the blue pen asks who wrote it, and Back leaves the page for one step', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await first(page)
  await page.evaluate(() => navigator.clipboard.writeText('h^2 + 5^2 = 13^2'))
  await page.getByLabel('Write a line of working').focus()
  await page.keyboard.press('Control+V')
  await page.keyboard.press('Enter')
  await expect(page.locator('.line.lent')).toHaveCount(0)
  await page.getByRole('button', { name: 'Someone else', exact: true }).click()
  // The line uses the height, so the drawing it leans on is borrowed with it.
  await expect(page.locator('.line.lent')).toHaveCount(2)
  await expect(page.getByText('That skips a step.')).toBeVisible()
  await page.getByLabel('Write a line of working').fill('h^2 = 144')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await expect(page.locator('.line.falls')).toHaveCount(1)
  await page.getByRole('button', { name: 'Do line 1 alone' }).click()
  await expect(page.getByRole('heading', { name: 'On your own' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Area of a triangle' })).toBeVisible()
})

test('an inequality is borrowed, lifted and done again alone on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.locator('textarea').first().fill('Solve 7 - 2x > 1')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const line = page.getByLabel('Write a line of working')
  await line.fill('-2x > -6')
  await line.press('Enter')
  await line.fill('x > 3')
  await line.press('Enter')
  await expect(page.getByText('This line allows x = 4. With that, the problem says −1 > 1.')).toBeVisible()
  await page.getByRole('button', { name: /Write it for me/ }).click()
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await page.getByRole('button', { name: 'Do line 2 alone' }).click()
  const [, k, sign, d] = (await page.locator('.exam').innerText()).match(/You have ([−\d]*)x ([<>≤≥]) ([−\d]+)\. Finish/)!
  const num = (t: string) => Number(t.replace('−', '-') + (/\d/.test(t) ? '' : '1'))
  const turn: Record<string, string> = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }
  await page.getByLabel('Your line').fill(`x ${num(k) < 0 ? turn[sign] : sign} ${num(d) / num(k)}`)
  await page.getByLabel('Your line').press('Enter')
  await expect(page.getByText('PAID BACK', { exact: false }).first()).toBeVisible()
  // The same problem again brings the same page back, so nothing borrowed can be copied in blue.
  await page.getByRole('button', { name: 'Tape it into my page' }).click()
  await expect(page.locator('.slip small').first()).toBeVisible()
})

test('Back closes the loan card, the new page window and the example, and stays in the app', async ({ page }) => {
  await first(page)
  for (const open of [/^Loan card/, 'New problem', 'See it on an example']) {
    await page.getByRole('button', { name: open }).click()
    await page.waitForTimeout(150)
    await page.goBack()
    await expect(page.getByLabel('Write a line of working')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Area of a triangle' })).toBeVisible()
  }
})

for (const [name, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } }))
  test(`fallen lines lie on top of each other and stay readable on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await first(page)
    await page.getByRole('button', { name: /Draw it for me/ }).click()
    const line = page.getByLabel('Write a line of working')
    for (const text of ['h^2 + 5^2 = 13^2', 'h = 12', 'A = 1/2 * 10 * 12 = 60']) {
      await line.fill(text)
      await line.press('Enter')
    }
    await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
    await page.waitForTimeout(2300)
    const boxes = await page.locator('.line.falls .ink').evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.bottom]))
    expect(boxes).toHaveLength(3)
    for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1] - 2)
  })

test('a pasted answer is charged for the steps it skips', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.locator('textarea').first().fill('Solve 3(x - 5) + 3x = 39')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByText('Got help somewhere else?').click()
  await page.getByRole('button', { name: /Paste an answer/ }).click()
  await page.locator('textarea').first().fill('The answer is x = 9')
  await page.getByRole('button', { name: /in red/ }).click()
  await expect(page.locator('.line.lent')).toHaveCount(3)
  await expect(page.getByText('That skips 2 steps.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Loan card/ })).toContainText('3')
})

test('a wrong line in a pasted answer is left out, and the right one lands in its place', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.locator('textarea').first().fill('Solve 4(x + 3) = 2x + 20')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByText('Got help somewhere else?').click()
  await page.getByRole('button', { name: /Paste an answer/ }).click()
  await page.locator('textarea').first().fill('First expand: 4x + 12 = 2x + 20. Then 2x = 6. So x = 4.')
  await page.getByRole('button', { name: /Leave out 1 wrong line/ }).click()
  await expect(page.locator('.line.lent .ink')).toHaveText([/4x\s*\+\s*12\s*=/, /2x\s*=\s*8/, /x\s*=\s*4/])
  await expect(page.getByText('I left out a wrong line.')).toBeVisible()
})

test('lines that do not use the borrowed step stay on the page', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: /Draw it for me/ }).click()
  const line = page.getByLabel('Write a line of working')
  for (const text of ['s = 18', 'A = sqrt(18*5*5*8)', 'A = 60']) { await line.fill(text); await line.press('Enter') }
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await expect(page.getByText('Without the help, 1 of 2 steps is left')).toBeVisible()
  await expect(page.locator('.line.falls')).toHaveCount(0)
})

test('a full method that was pasted is paid back with a whole new problem', async ({ page }) => {
  await first(page)
  await page.getByText('Got help somewhere else?').click()
  await page.getByRole('button', { name: /Paste an answer/ }).click()
  await page.locator('textarea').first().fill('s = (13 + 13 + 10)/2 = 18\nA = √(18 × 5 × 5 × 8) = √3600 = 60 cm²')
  await page.getByRole('button', { name: /in red/ }).click()
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await page.locator('.owed button, .rail button').first().click()
  await expect(page.getByText('Do the whole problem, any way you like.')).toBeVisible()
  const [side, base] = (await page.locator('.exam .prompt').innerText()).match(/\d+/g)!.map(Number)
  await page.getByLabel('Your line').fill(`A = ${(base * Math.sqrt(side ** 2 - (base / 2) ** 2)) / 2}`)
  await page.keyboard.press('Enter')
  await expect(page.getByText('PAID BACK')).toBeVisible()
})

test('a bare right answer waits for a line it can come from', async ({ page }) => {
  await first(page)
  const line = page.getByLabel('Write a line of working')
  await line.fill('60'); await line.press('Enter')
  await expect(page.getByText('Now write one line that shows how you got it')).toBeVisible()
  await expect(page.getByText(/^Finished/)).toHaveCount(0)
  await line.fill('h = 12'); await line.press('Enter')
  await expect(page.getByText(/^Finished/).first()).toBeVisible()
})

test('substitution after a borrowed elimination step stands on its own', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.getByText(/^All \d+ kinds of problem/).click()
  await page.getByRole('button', { name: 'Two equations', exact: true }).click()
  await page.getByRole('button', { name: /Write it for me/ }).click()
  const line = page.getByLabel('Write a line of working')
  for (const text of ['x = y + 1', '2(y + 1) + y = 11', 'y = 3', 'x = 4']) { await line.fill(text); await line.press('Enter') }
  await page.getByRole('button', { name: /^Take the red lines? away$/ }).click()
  await expect(page.getByText('Without the help, 2 of 3 steps are left')).toBeVisible()
  await expect(page.locator('.line.falls')).toHaveCount(0)
})

test('a worksheet stays, so the next question is one press away', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  const box = page.getByLabel('Type or paste a problem')
  await box.fill('Solve each equation.\n1) 3x + 5 = 20\n2) 2x - 7 = 9\nFactor each expression.\n3) x^2 + 5x + 6\n4) Describe the water cycle.')
  await expect(page.getByText('I found 3 problems. Pick one to start')).toBeVisible()
  await expect(page.getByText('One I can’t check yet')).toBeVisible()
  await page.locator('main').getByRole('button', { name: /3x \+ 5 = 20/ }).click()
  const line = page.getByLabel('Write a line of working')
  for (const text of ['3x = 15', 'x = 5']) {
    await line.fill(text)
    await page.keyboard.press('Enter')
  }
  await expect(page.getByText('1 of 3 opened. Next: 2x − 7 = 9')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Next on your worksheet' }).click()
  await expect(page.locator('main').getByText('Solve 2x − 7 = 9')).toBeVisible()
  // The list says where every question stands, and opens the same page again.
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await expect(page.locator('main').getByRole('button', { name: /3x \+ 5 = 20/ })).toContainText('Finished')
  await page.locator('main').getByRole('button', { name: /3x \+ 5 = 20/ }).click()
  await expect(page.locator('.line .ink').first()).toContainText(/3x\s*=\s*15/)
})

test('an answer that was read and closed is still borrowed', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.getByLabel('Type or paste a problem').fill('4(x + 3) = 2x + 20')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByText('Got help somewhere else?').click()
  await page.getByRole('button', { name: /Paste an answer/ }).click()
  await page.getByLabel('The answer you were given').fill('2x = 8\nx = 4')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.getByLabel('Write a line of working').fill('2x = 8')
  await page.keyboard.press('Enter')
  await expect(page.getByText('The answer you pasted showed you this step, so it goes in red.')).toBeVisible()
  await expect(page.locator('.line.lent, .line .lent').first()).toBeVisible()
})

test('an answer typed twice does not hold itself up', async ({ page }) => {
  await first(page)
  await page.getByRole('button', { name: 'New problem', exact: true }).click()
  await page.getByLabel('Type or paste a problem').fill('4(x + 3) = 2x + 20')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const line = page.getByLabel('Write a line of working')
  for (const says of ['Now write one line that shows how you got it', 'You’ve already got that answer']) {
    await line.fill('x = 4')
    await page.keyboard.press('Enter')
    await expect(page.getByText(says)).toBeVisible()
  }
  await expect(page.getByText('Finished', { exact: false })).toHaveCount(0)
})
