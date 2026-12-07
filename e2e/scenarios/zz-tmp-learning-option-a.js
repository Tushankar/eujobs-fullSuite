import { signInWithForm, waitForSettled } from '../lib/flows.js'

/**
 * Temporary (2026-12-07): screenshots of the rebuilt Learning page (canvas option A) for Emma, who owns a course:
 * the whole page in light and dark, the Filters dialog and a filter in force. Delete once the owner has seen them.
 */
export default {
  name: 'ZZ Learning option A',
  viewports: ['D', 'M'],
  async run(ctx) {
    const handle = await ctx.newPage()
    const { page } = handle
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
    await signInWithForm(page, ctx.webUrl, '/sign-in', ctx.seedCredentials.email('emma'), ctx.seedCredentials.password)
    const { width, height } = page.viewport()
    const open = async () => {
      await page.goto(`${ctx.webUrl}/candidate/learning`, { waitUntil: 'networkidle0' })
      await page.waitForSelector('[data-catalogue] [data-course-card]', { visible: true })
      await waitForSettled(page)
    }
    // A tall window shows the whole page in one picture.
    await page.setViewport({ width, height: 2700 })
    await open()
    await handle.checkOverflow()
    await ctx.screenshot(page, '1-learning')

    await page.setViewport({ width, height })
    await page.click('[data-course-filters]')
    await page.waitForSelector('[data-course-filter-groups]', { visible: true })
    await new Promise((resolve) => setTimeout(resolve, 500))
    await ctx.screenshot(page, '2-filters-dialog')
    await page.evaluate(() => [...document.querySelectorAll('[data-course-filter-groups] button')].find((button) => button.textContent === 'Foundation').click())
    await page.keyboard.press('Escape')
    await page.waitForSelector('[role="dialog"]', { hidden: true })
    await page.waitForSelector('[data-filter-chips]', { visible: true })
    await waitForSettled(page)
    await handle.checkOverflow()
    await ctx.screenshot(page, '3-filtered')

    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
    await page.setViewport({ width, height: 2700 })
    await open()
    await ctx.screenshot(page, '4-dark')
    ctx.assertClean(handle.issues, 'learning option A')
  },
}
