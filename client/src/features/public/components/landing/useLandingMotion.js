import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motionLevel, rendered, visibleLoops } from './motionSupport.js'
import { animateSvgs } from './svgMotion.js'

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollToPlugin)

/*
 * Landing page motion (owner 2026-11-11: GSAP, premium and restrained). Targets are marked in the markup:
 *   data-hero-header, data-hero-line (inside an overflow-hidden line), data-hero-fade, data-hero-art (its children
 *   are the photo cards), data-parallax="<px>" (drifts while the hero scrolls away), data-twinkle, data-float,
 *   data-marquee (a track holding its items twice), data-reveal (children rise in once on scroll), data-stagger
 *   (children rise in as a batch), data-wipe (image unveils), data-zoom (photo settles from a slight zoom).
 * With "reduce motion" on (phones often switch it on in battery saver) elements still fade in, but nothing moves,
 * drifts, zooms or loops: the accessible version of the same page.
 * Perf 2026-12-07 (motionSupport.js): what a screen does not display is not animated, endless loops pause off screen,
 * and the `lite` device level leaves out the scroll parallax and the heaviest SVG motion.
 */
const CONDITIONS = { full: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }
const ease = 'power3.out'

/** Smooth scroll to a section (instant with reduce motion). */
export function scrollToSection(target) {
  const reduce = window.matchMedia(CONDITIONS.reduce).matches
  gsap.to(window, { duration: reduce ? 0 : 1, scrollTo: { y: target, offsetY: 84 }, ease: 'power3.inOut' })
}

/** Hero entrance, parallax, ambient loops, the logo marquee and smooth in-page links: set up once. */
function useHeroMotion(scope) {
  useGSAP(
    () => {
      const q = gsap.utils.selector(scope)
      const mm = gsap.matchMedia()
      mm.add(CONDITIONS, ({ conditions }) => {
        const move = conditions.reduce ? 0 : 1
        // The photo cards are not displayed under 1200px; GSAP forces a layout for every hidden element it animates.
        const art = q('[data-hero-art] > *').filter(rendered)
        const drifting = motionLevel() === 'full' ? q('[data-parallax]').filter(rendered) : []
        const intro = gsap
          .timeline({ defaults: { ease, duration: 0.9 } })
          .from(q('[data-hero-header]'), { y: -24 * move, opacity: 0, duration: 0.7 })
          .from(q('[data-hero-line]'), move ? { yPercent: 110, stagger: 0.12, duration: 1 } : { opacity: 0, stagger: 0.12 }, '-=0.35')
          .from(q('[data-hero-fade]'), { y: 24 * move, opacity: 0, stagger: 0.1 }, '-=0.6')
        if (art.length) intro.from(art, { y: 40 * move, opacity: 0, scale: move ? 0.96 : 1, stagger: 0.06, duration: 0.8 }, 0.35)
        if (!move) return undefined

        const loops = visibleLoops()
        drifting.forEach((element) => {
          gsap.to(element, {
            y: Number(element.dataset.parallax),
            ease: 'none',
            scrollTrigger: { trigger: element.closest('section'), start: 'top top', end: 'bottom top', scrub: 0.6 },
          })
        })
        q('[data-twinkle]').forEach((element, index) => loops.add(element, gsap.to(element, { opacity: 0.15, duration: 1.4, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1.6 + index * 0.3 })))
        q('[data-float]').forEach((element, index) =>
          loops.add(element, gsap.to(element, { y: index % 2 ? 10 : -10, rotation: index % 2 ? -6 : 6, duration: 5 + index, repeat: -1, yoyo: true, ease: 'sine.inOut' })),
        )
        q('[data-marquee]').forEach((track) => {
          const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 })
          track.addEventListener('mouseenter', () => loop.timeScale(0.15))
          track.addEventListener('mouseleave', () => loop.timeScale(1))
          // Watched on the strip around it: the track itself slides out to the left.
          loops.add(track.parentElement, loop)
        })
        return () => loops.stop()
      })

      const root = scope.current
      // In-page links: "#jobs" and "/#jobs" (the footer's, shared with the other public pages).
      const onClick = (event) => {
        const link = event.target.closest('a[href^="#"], a[href^="/#"]')
        const hash = link?.getAttribute('href').replace(/^\//, '')
        const target = hash && document.querySelector(hash)
        if (!target) return
        event.preventDefault()
        scrollToSection(target)
        history.replaceState(null, '', hash)
      }
      root.addEventListener('click', onClick)
      return () => root.removeEventListener('click', onClick)
    },
    { scope },
  )
}

/** Scroll reveals; re-run once the live jobs and FAQs are in the page (`ready`). */
function useScrollReveals(scope, ready) {
  useGSAP(
    () => {
      if (!ready) return
      const q = gsap.utils.selector(scope)
      const mm = gsap.matchMedia()
      mm.add(CONDITIONS, (context) => {
        const move = context.conditions.reduce ? 0 : 1
        // In three passes: read what is displayed, write every start state, then make the scroll triggers (they measure
        // the page). Mixed, the browser laid the whole page out again for each element (perf 2026-12-07).
        const groups = q('[data-stagger]').map((group) => gsap.utils.toArray(group.children).filter(rendered))

        const plays = []
        const playAt = (trigger, start, tween) => plays.push({ trigger, start, once: true, onEnter: () => tween.play() })
        q('[data-reveal]').forEach((element) => {
          playAt(element, 'top 97%', gsap.from(element.children, { y: 36 * move, opacity: 0, stagger: 0.12, duration: 0.9, ease, paused: true }))
        })
        groups.forEach((items) => gsap.set(items, { y: 40 * move, opacity: 0 }))
        q('[data-wipe]').forEach((element) => {
          const wipe = move
            ? gsap.fromTo(element, { clipPath: 'inset(0% 0% 100% 0% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.2, ease: 'power4.out', paused: true })
            : gsap.from(element, { opacity: 0, duration: 0.8, paused: true })
          playAt(element, 'top 85%', wipe)
        })
        if (move) {
          q('[data-zoom]').forEach((element) => playAt(element, 'top 90%', gsap.from(element, { scale: 1.12, duration: 1.6, ease: 'power2.out', paused: true })))
        }
        // 2026-11-13: the decorative SVGs draw in, pulse and drift (svgMotion.js).
        const removeSvgMotion = move ? animateSvgs(scope, context, motionLevel()) : undefined

        plays.forEach((trigger) => ScrollTrigger.create(trigger))
        groups.forEach((items) => {
          ScrollTrigger.batch(items, {
            start: 'top 97%',
            once: true,
            onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, stagger: 0.08, duration: 0.8, ease, overwrite: true }),
          })
        })
        ScrollTrigger.refresh()
        return removeSvgMotion
      })
    },
    { scope, dependencies: [ready], revertOnUpdate: true },
  )
}

export function useLandingMotion(scope, ready) {
  useHeroMotion(scope)
  useScrollReveals(scope, ready)
}

/** Counts a number up when it scrolls into view (shown directly under reduce motion); `render(n)` gives the text. */
export function useCountUp(ref, value, render) {
  useGSAP(
    () => {
      const element = ref.current
      if (!element || value == null) return
      // Only when it differs (a count that ran before): a write here made every count's scroll trigger lay the page
      // out again (perf 2026-12-07).
      const text = render(value)
      if (element.textContent !== text) element.textContent = text
      if (value === 0 || window.matchMedia(CONDITIONS.reduce).matches) return
      const counter = { n: 0 }
      gsap.to(counter, {
        n: value,
        duration: 1.4,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 97%', once: true },
        onStart: () => {
          element.textContent = render(0)
        },
        onUpdate: () => {
          element.textContent = render(Math.round(counter.n))
        },
      })
    },
    { dependencies: [value] },
  )
}
