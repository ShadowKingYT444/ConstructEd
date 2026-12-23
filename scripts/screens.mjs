// Plays the real app and saves a picture of every screen. Start the app first, then:
//   node scripts/screens.mjs http://127.0.0.1:5173/ docs/screens
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const [url = 'http://127.0.0.1:5173/', out = 'docs/screens'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(process.platform === 'linux' ? { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] } : {})

async function tour(size, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  page.setDefaultTimeout(9000)
  let n = 0
  const shot = async (name, wait = 900, on = page) => {
    await on.waitForTimeout(wait)
    await on.screenshot({ path: `${out}/${size}-${String(++n).padStart(2, '0')}-${name}.png` })
  }
  const press = (name) => page.getByRole('button', { name }).first().click()
  const write = async (...lines) => {
    for (const text of lines) {
      await page.getByLabel('Write a line of working').fill(text)
      await page.keyboard.press('Enter')
    }
  }
  const draw = async (along) => {
    const svg = page.locator('.figure').first()
    await svg.scrollIntoViewIfNeeded()
    const [a, b] = await svg.evaluate((el, k) => {
      const p = el.querySelector('.fig-line').getAttribute('d').match(/-?[\d.]+/g).map(Number)
      const r = el.getBoundingClientRect()
      const at = (x, y) => [r.left + (x * r.width) / 460, r.top + (y * r.height) / 340]
      return [at(p[0], p[1]), at(p[2] + (p[4] - p[2]) * k, p[3] + (p[5] - p[3]) * k)]
    }, along)
    await page.mouse.move(...a)
    await page.mouse.down()
    for (let i = 1; i <= 14; i++) await page.mouse.move(a[0] + ((b[0] - a[0]) * i) / 14 + Math.sin(i / 2) * 1.6, a[1] + ((b[1] - a[1]) * i) / 14)
    await page.mouse.up()
  }
  const go = async (name) => {
    const drawer = page.getByRole('button', { name: /^Threads/ })
    if (await drawer.isVisible()) await drawer.click()
    await page.locator('.shelf').getByRole('button', { name }).click()
  }
  const start = async (text) => {
    await go('New problem')
    await page.getByLabel('Type or paste a problem').fill(text)
    await page.keyboard.press('Enter')
  }
  /** Clears an old picture out of the way, so that each one starts at the top of what it shows. */
  const see = (what) => page.locator(what).last().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 20))

  await page.goto(url)
  await shot('first-screen')
  await press('Take the red line away')
  await shot('the-idea-in-one-click', 1100)
  await press('Area of a triangle')
  await press(/Draw it for me/)
  await write('h^2 + 5^2 = 13^2', 'h = 12', 'A = 60')
  await page.evaluate(() => scrollTo(0, 0))
  await shot('your-ink-and-borrowed-ink')
  await press('Lift the borrowed ink')
  await page.evaluate(() => scrollTo(0, 0))
  await shot('lifted', 2400)
  await press('Do line 1 alone')
  await draw(0.2)
  await shot('exam-book-miss')
  await press('Try another one')
  await draw(0.5)
  await shot('exam-book-paid-back', 1500)
  await press('Tape it into my page')
  await shot('taped-in', 1500)
  await press('Check I get it')
  await press('It gets bigger')
  await page.getByLabel('Top corner, sideways').fill('9')
  await see('.check')
  await shot('check-in-svg')
  await start('A ball is kicked at 18 m/s at 50°. How long is it in the air?')
  await press('Check I get it')
  await press('They land together')
  await page.getByLabel('Upward speed').fill('12')
  await see('.check')
  await shot('check-in-3d', 1500)
  await start('4(x + 3) = 2x + 20')
  await write('4x + 3 = 2x + 20')
  await page.getByLabel('Ask about this page').fill('why do both terms get multiplied?')
  await page.keyboard.press('Enter')
  await shot('a-mistake-and-a-question')
  await page.getByText('Got help somewhere else?').click()
  await press(/Paste an answer/)
  await page.getByLabel('The answer you were given').fill('4x + 12 = 2x + 20\n2x = 8\nx = 6')
  await shot('chatbot-answer-checked')
  await press(/Leave out 1 wrong line/)
  await go('New problem')
  await page.getByLabel('Add a file or photo').setInputFiles('e2e/files/photo.png')
  await page.getByText('Here’s what I read.').waitFor({ timeout: 30000 })
  await shot('photo-of-a-worksheet')
  await press('Use these 5 problems')
  await shot('worksheet')
  await go('New problem')
  await page.getByLabel('Add a file or photo').setInputFiles('e2e/files/biology.txt')
  await shot('notes-in-any-subject')
  await press('Learn these notes')
  await page.getByLabel('What you remember').fill('water moves through a membrane from low to high concentration, no energy needed')
  await page.keyboard.press('Enter')
  await shot('what-the-notes-had-to-add')
  await press('Lift the red ink')
  await page.getByLabel('Missing word').first().fill('across')
  await shot('put-the-words-back', 1200)
  await go('Exam prep')
  const day = await page.evaluate(() => { const d = new Date(Date.now() + 5 * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
  await page.locator('.fields input').first().fill('End of term test')
  await page.getByLabel('Date').fill(day)
  await shot('when-is-your-test')
  await press('Make my plan')
  await shot('plan-for-each-day')
  await press('6 questions')
  await page.getByLabel('Answer').first().fill('x = 7')
  await shot('practice-test')
  await press(/^Hand it in/)
  await shot('practice-test-marked')
  await go(/^Loan card/)
  await shot('loan-card')
  if (await page.getByRole('button', { name: /^Threads/ }).isVisible()) await page.getByRole('button', { name: /^Threads/ }).click()
  await page.waitForTimeout(400)
  await page.locator('.thread').nth(1).hover()
  await page.locator('.thread .more').nth(1).click()
  await shot('threads')
  await context.close()
}
await Promise.all([tour('desktop', { width: 1440, height: 900 }), tour('phone', { width: 390, height: 844 })])
await browser.close()
