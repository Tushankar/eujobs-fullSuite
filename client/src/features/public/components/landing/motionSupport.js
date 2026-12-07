/*
 * What keeps the landing motion cheap on a phone (perf 2026-12-07: PageSpeed mobile 44, 1 s of blocked main thread).
 * Nothing here changes how an animation looks; it decides which ones a device runs and when their setup happens.
 */

/**
 * How much motion this device gets (owner 2026-12-07: "based on device level show the animations"):
 *   full  every animation;
 *   lite  the phone layout (under 900px, where the stylesheet already hides most decorations) and low-powered or
 *         data-saving devices: every entrance, scroll reveal, count-up, the logo marquee and the floating glass stay;
 *         the decorative layer that costs the most does not run (see svgMotion.js and useLandingMotion.js).
 * Read once per page load; "reduce motion" is separate and handled by gsap.matchMedia.
 */
export function motionLevel() {
  const { hardwareConcurrency: cores = 8, deviceMemory: memory = 8, connection } = navigator
  const weak = cores <= 2 || memory <= 2 || connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '')
  return weak || window.matchMedia('(max-width: 899px)').matches ? 'lite' : 'full'
}

/** Whether the element has a box on this screen. GSAP forces a layout for every `display: none` element it animates. */
export const rendered = (element) => element.getClientRects().length > 0

/**
 * Endless tweens that run only while their element is on (or just off) the screen: `add(element, tween)` hands one
 * over, `stop()` ends the watching. A tween picks up where it paused, so nothing looks different.
 */
export function visibleLoops() {
  const loops = new Map()
  const onScreen = new Map()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        onScreen.set(target, isIntersecting)
        for (const tween of loops.get(target)) tween.paused(!isIntersecting)
      }
    },
    { rootMargin: '120px' },
  )
  return {
    add(element, tween) {
      tween.paused(!onScreen.get(element))
      if (!loops.has(element)) {
        loops.set(element, [])
        observer.observe(element)
      }
      loops.get(element).push(tween)
      return tween
    },
    stop: () => observer.disconnect(),
  }
}

/**
 * Setup that waits until its element is within a screen of the viewport: `add(element, setup)`, `stop()`. The page
 * prepares what is about to be seen instead of every section in one long task at load.
 * Owner 2026-12-07 (option 3): at load several drawings come near at once and their setups made one ~160 ms task on a
 * slow CPU. Now the top-most runs at once, as before, and each of the others in its own task right after.
 */
export function nearScreen() {
  const setups = new Map()
  const queue = []
  let timer = null
  const runNext = () => {
    timer = null
    queue.shift()?.()
    if (queue.length) timer = setTimeout(runNext, 0)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      const near = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      for (const { target } of near) {
        observer.unobserve(target)
        queue.push(setups.get(target))
        setups.delete(target)
      }
      if (queue.length && timer === null) runNext()
    },
    { rootMargin: '100% 0px' },
  )
  return {
    add(element, setup) {
      setups.set(element, setup)
      observer.observe(element)
    },
    stop: () => {
      observer.disconnect()
      clearTimeout(timer)
      timer = null
      queue.length = 0
    },
  }
}
