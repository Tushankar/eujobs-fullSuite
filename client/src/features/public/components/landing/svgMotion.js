import gsap from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { nearScreen, rendered, visibleLoops } from './motionSupport.js'

gsap.registerPlugin(DrawSVGPlugin)

/*
 * Motion of the landing page's decorative SVGs (owner 2026-11-13: "all the SVGs, high level"; scroll-triggered, never
 * pinned or scrubbed). Inline SVGs (InlineSvg) carry data-svg:
 *   pattern  the shapes trace themselves in (outline first, then the fill) and the pattern drifts slowly;
 *   circuit  as pattern, then light pulses run along the traces;
 *   orbit    the hero's orbit line draws in, then a comet runs along it;
 *   icon     the strokes draw in when the icon scrolls into view.
 * <img> glows (data-glow) breathe and drift; sparkles (data-sparkle) pulse and turn; card line fans (data-lines) sweep in. Called only without reduce motion.
 *
 * Perf 2026-12-07: an SVG is prepared when it comes within a screen of the viewport (hidden until then, so it never
 * shows drawn before it draws), endless loops pause off screen, and decorations a phone does not display are left
 * alone. On the `lite` level (motionSupport.js) patterns and circuits fade in instead of tracing every shape, and
 * the drift, the pulses and the breathing glows do not run.
 */
const SHAPES = 'path, circle, ellipse, rect, line, polyline, polygon'
const PULSE = '#0a6cf0'
const random = gsap.utils.random
const painted = (value) => value && value !== 'none'

/** The visible shapes: not inside defs, masks or clip paths, and not a gradient-filled backdrop. */
function shapesOf(root) {
  return [...root.querySelectorAll(SHAPES)].filter((shape) => !shape.closest('defs, mask, clipPath') && !(shape.getAttribute('fill') ?? '').startsWith('url('))
}

/** Each shape with its stroke and fill, all read before anything is written (a read after a write restyles the SVG). */
function stylesOf(shapes) {
  return shapes.map((shape) => {
    const { stroke, fill } = getComputedStyle(shape)
    return { shape, stroke, fill }
  })
}

/**
 * DrawSVG measures each shape (getBBox, getTotalLength) as its tween is made, right after the previous tween wrote a
 * dash style, so every shape cost a full layout (perf 2026-12-07: PageSpeed "forced reflow"). This measures them all in
 * one pass, before anything is written, and hands DrawSVG those values. A dash style never changes a shape's geometry,
 * so they are the numbers it would get itself. `give` copies a measured shape's values to its clones (the pulses).
 * The returned function puts the shapes' own methods back; a tween made after that simply measures again.
 */
function measureAll(shapes, give = []) {
  const done = []
  const lend = (shape, box, length) => {
    shape.getBBox = () => box
    shape.getTotalLength = () => length
    done.push(shape)
  }
  const values = new Map()
  for (const shape of shapes) {
    try {
      values.set(shape, [shape.getBBox(), shape.getTotalLength()])
    } catch {
      // Not measurable here (Firefox throws for hidden shapes): DrawSVG measures it itself, as before.
    }
  }
  values.forEach(([box, length], shape) => lend(shape, box, length))
  give.forEach(([clone, source]) => values.has(source) && lend(clone, ...values.get(source)))
  return () =>
    done.forEach((shape) => {
      delete shape.getBBox
      delete shape.getTotalLength
    })
}

/** A timeline that outlines every shape, then fills the filled ones; it plays when `trigger` scrolls in. */
function traceIn(root, { trigger = root, amount = 1.4, duration = 1.1, delay = 0 } = {}) {
  const shapes = stylesOf(shapesOf(root))
  if (!shapes.length) return null
  const release = measureAll(shapes.map(({ shape }) => shape))
  const filled = shapes.filter(({ stroke }) => !painted(stroke))
  filled.forEach(({ shape, fill }) => gsap.set(shape, { stroke: fill, strokeWidth: 0.9, fillOpacity: 0 }))
  const timeline = gsap.timeline({ delay, scrollTrigger: { trigger, start: 'top 88%', once: true } })
  shapes.forEach(({ shape, stroke }, index) => {
    const at = (index / shapes.length) * amount
    timeline.fromTo(shape, { drawSVG: '0%' }, { drawSVG: '100%', duration, ease: 'power2.inOut' }, at)
    if (!painted(stroke)) timeline.to(shape, { fillOpacity: 1, strokeWidth: 0, duration: 0.6, ease: 'power1.out' }, at + duration * 0.7)
  })
  release()
  return timeline
}

/** A slow, endless float of a whole pattern. */
function drift(element, distance = 10) {
  return gsap.to(element, { x: random(-distance, distance), y: random(-distance * 0.8, distance * 0.8), duration: random(9, 14), ease: 'sine.inOut', repeat: -1, yoyo: true })
}

/** Light pulses along the `count` longest traces: a glowing copy shows a short dash that runs to the end and repeats. */
function pulses(root, loops, { count = 8, width = 1.6, start = 0, color = PULSE, glow = `0 0 2px ${PULSE}` } = {}) {
  const traces = shapesOf(root)
    .map((shape) => [shape, shape.getTotalLength?.() ?? 0])
    .filter(([, length]) => length > 40)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
  // Perf 2026-12-07: the copies share their trace's geometry; measured once up front instead of a layout per copy.
  const pairs = traces.map(([trace]) => [trace.cloneNode(), trace])
  const release = measureAll(
    pairs.map(([, trace]) => trace),
    pairs,
  )
  const made = pairs.map(([pulse, trace]) => {
    pulse.removeAttribute('id')
    pulse.setAttribute('fill', 'none')
    pulse.setAttribute('data-pulse', '')
    pulse.style.filter = `drop-shadow(${glow})`
    trace.after(pulse)
    gsap.set(pulse, { stroke: color, strokeWidth: width, strokeLinecap: 'round', fillOpacity: 0, opacity: 0.9, drawSVG: '0% 0%' })
    loops.add(root, gsap.fromTo(pulse, { drawSVG: '0% 7%' }, { drawSVG: '93% 100%', duration: random(1.6, 2.8), ease: 'none', repeat: -1, repeatDelay: random(0.6, 3.2), delay: start + random(0, 2.5) }))
    return pulse
  })
  release()
  return made
}

/**
 * Sets up every decorative SVG under `scope`. `context` is the GSAP context of the caller: what is created later (when
 * an SVG nears the screen) joins it, so it is reverted with the rest. Returns a cleanup.
 */
export function animateSvgs(scope, context, level) {
  const q = gsap.utils.selector(scope)
  const lite = level === 'lite'
  const added = []
  const loops = visibleLoops()
  const near = nearScreen()
  /** Hidden until `setup` has run (it leaves the shapes undrawn), which happens when the element nears the screen. */
  const later = (element, setup) => {
    gsap.set(element, { visibility: 'hidden' })
    near.add(element, () =>
      context.add(() => {
        setup()
        gsap.set(element, { clearProps: 'visibility' })
      }),
    )
  }
  const sectionOf = (element) => element.closest('section') ?? element
  // Perf 2026-12-07: every "is it displayed" check first; after the first write each one laid the page out again.
  const litePatterns = lite ? q('[data-svg="pattern"], [data-svg="circuit"]').filter(rendered) : []
  const orbits = q('[data-svg="orbit"]').filter(rendered)
  const sparkles = q('[data-sparkle]').filter(rendered)

  if (lite) {
    // One fade for the whole drawing instead of a tween per shape.
    litePatterns.forEach((element) => gsap.from(element, { opacity: 0, duration: 1.4, ease: 'power1.out', scrollTrigger: { trigger: sectionOf(element), start: 'top 88%', once: true } }))
  } else {
    // The drift moves the inner <svg>, so it never fights a wrapper's own motion (the hero pattern's parallax).
    q('[data-svg="pattern"]').forEach((element) =>
      later(element, () => {
        traceIn(element, { trigger: sectionOf(element), amount: 1.8 })
        loops.add(element, drift(element.firstElementChild))
      }),
    )

    // Pulses start once the circuit has traced itself in.
    q('[data-svg="circuit"]').forEach((element) =>
      later(element, () => {
        const intro = traceIn(element, { trigger: sectionOf(element), amount: 1.2, duration: 1 })
        const start = () => added.push(...pulses(element, loops))
        if (intro) intro.eventCallback('onComplete', start)
        else start()
        loops.add(element, drift(element.firstElementChild, 6))
      }),
    )
  }

  orbits.forEach((element, index) => {
    const line = shapesOf(element)
    const release = measureAll(line)
    gsap.fromTo(line, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.6, ease: 'power2.inOut', delay: 1.1 + index * 0.25 })
    release()
    added.push(...pulses(element, loops, { count: 1, width: 2.2, start: 2.8, color: '#fff', glow: '0 0 4px #fff' }))
  })

  q('[data-svg="icon"]').forEach((element) =>
    later(element, () => {
      const lines = stylesOf(shapesOf(element))
        .filter(({ stroke }) => painted(stroke))
        .map(({ shape }) => shape)
      const release = measureAll(lines)
      gsap.fromTo(lines, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.1, stagger: 0.12, ease: 'power2.inOut', scrollTrigger: { trigger: element, start: 'top 92%', once: true } })
      release()
    }),
  )

  // The category cards' line fans sweep in from the right as the cards appear.
  const fans = q('[data-lines]')
  if (fans.length) {
    gsap.fromTo(fans, { opacity: 0, x: 40, scale: 1.12 }, { opacity: 1, x: 0, scale: 1, duration: 1.4, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: fans[0].closest('section'), start: 'top 80%', once: true } })
  }

  if (!lite) {
    q('[data-glow]').forEach((glow, index) => {
      loops.add(glow, gsap.fromTo(glow, { opacity: 0.7, scale: 0.94 }, { opacity: 1, scale: 1.08, x: index % 2 ? -40 : 40, duration: random(6, 9), ease: 'sine.inOut', repeat: -1, yoyo: true, delay: index * 0.4 }))
    })
  }

  sparkles.forEach((sparkle, index) => {
    loops.add(sparkle, gsap.to(sparkle, { scale: 1.25, rotation: index % 2 ? -18 : 18, transformOrigin: '50% 50%', duration: 2.2, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 1.4 + index * 0.5 }))
  })

  // Pulses made after the trace-in sit outside the GSAP context, so their endless tweens are killed here too.
  return () => {
    loops.stop()
    near.stop()
    added.forEach((pulse) => {
      gsap.killTweensOf(pulse)
      pulse.remove()
    })
  }
}
