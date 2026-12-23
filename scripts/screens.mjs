// Plays the real app and saves a picture of every screen. Start the app first, then:
//   node scripts/screens.mjs http://127.0.0.1:5173/ docs/screens
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const [url = 'http://127.0.0.1:5173/', out = 'docs/screens'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(process.platform === 'linux' ? { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] } : {})

async function tour(size, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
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
  const start = async (name) => {
    await press('New page')
    await page.getByRole('dialog').getByRole('button', { name }).click()
  }

  await page.goto(url)
  await shot('first-visit')
  await press(/Draw it for me/)
  await write('h^2 + 5^2 = 13^2', 'h = 12', 'A = 1/2 * 10 * 12 = 60')
  await shot('two-inks')
  await press('Lift the borrowed ink')
  await shot('lifted', 2600)
  await press('Do line 1 alone')
  await shot('exam-book')
  await draw(0.2)
  await shot('exam-miss')
  await press('Try another one')
  await draw(0.5)
  await shot('exam-paid-back')
  await press('Tape it into my page')
  await shot('taped-in', 1600)
  await start(/^Time in the air/)
  await press(/Draw it for me/)
  await write('vy = 20 sin 35 = 11.5')
  await press(/Tell me the idea/)
  await write('t = 2 * 11.5 / 9.8', 't = 2.35 s')
  await shot('physics')
  await start(/^Tangent to a curve/)
  await write("f'(x) = 2x - 4", 'm = 3')
  await press(/Ask me a question/)
  await shot('calculus-help')
  await press(/Loan card/)
  await shot('loan-card')
  await press('New page')
  await page.getByLabel('Type or paste problems').fill('Solve each equation.\n1. 4(x + 3) = 2x + 20\n2. x^2 - 7x + 12 = 0\nFactor each expression.\n3. x^2 + 5x + 6\nWord problems\n4. A ball is kicked at 18 m/s at 50°. How long is it in the air?\n5. A coat costs $60 after 25% off. What was the original price?\n6. Describe how you checked question 5.')
  await shot('your-homework')
  await page.getByRole('dialog').getByRole('button', { name: /4\(x \+ 3\)/ }).click()
  await press(/Paste an answer/)
  await page.getByLabel('The answer you were given').fill('Sure! First expand: 4x + 12 = 2x + 20.\nThen take away 2x and 12: 2x = 6.\nSo x = 4.')
  await shot('paste-an-answer')
  await press(/put the rest in red/)
  await press(/Loan card/)
  await page.getByRole('button', { name: /Copy a tutor link/ }).click()
  const tutor = await context.newPage()
  await tutor.goto(await page.evaluate(() => navigator.clipboard.readText()))
  await shot('tutor-link', 1200, tutor)
  await context.close()
}
await Promise.all([tour('desktop', { width: 1440, height: 900 }), tour('phone', { width: 390, height: 844 })])
await browser.close()
