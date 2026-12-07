import { signInWithForm, waitForSettled } from '../lib/flows.js'

/**
 * Temporary (2026-12-07): screenshots of the rebuilt Learning page (canvas option A) for Emma, who owns a course:
 * light, dark and French, with the Filters dialog open and a filter in force. Delete once the owner has seen them.
 */
export default {
  name: 'ZZ Learning option A',
  viewports: ['D', 'M'],
  async run(ctx) {
    const handle = await ctx.newPage()
    const { page } = handle
    await signInWithForm(page, ctx.webUrl, '/sign-in', ctx.seedCredentials.email('emma'), ctx.seedCredentials.password)
    await page.goto(`${ctx.webUrl}/candidate/learning`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-catalogue] [data-course-card]', { visible: true })
    await waitForSettled(page)
    await handle.checkOverflow()
    await ctx.screenshot(page, '1-learning')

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

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
    await page.goto(`${ctx.webUrl}/candidate/learning`, { waitUntil: 'networkidle0' })
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
    await page.waitForSelector('[data-catalogue] [data-course-card]', { visible: true })
    await waitForSettled(page)
    await ctx.screenshot(page, '4-dark')
    ctx.assertClean(handle.issues, 'learning option A')
  },
}
