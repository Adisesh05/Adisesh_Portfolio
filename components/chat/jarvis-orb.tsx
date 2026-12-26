'use client'

import { useEffect, useId, useRef, type CSSProperties } from 'react'
import { OrbEmotes, OrbProps } from '@/components/chat/orb-props'
import { cn } from '@/lib/utils'

export type JarvisOrbState = 'idle' | 'thinking' | 'speaking'

// Shell geometry in the orb's 100x100 canvas: a wireframe globe (meridian ellipses
// are the sphere radius times sin of the longitude, parallels sit at real
// latitudes) inside three tilted orbit rings.
const GLOBE_MERIDIANS = [13.7, 28.3, 38]

const GLOBE_PARALLELS = [
  { cy: 35.5, rx: 36.9, ry: 11.8 },
  { cy: 50, rx: 40, ry: 12.8 },
  { cy: 64.5, rx: 36.9, ry: 11.8 },
]

// Ramanujan's ellipse perimeter, accurate to well under 0.1% for these orbits.
// The satellites travel on a dash the length of the ring, so they need the
// real perimeter in user units.
function ellipsePerimeter(rx: number, ry: number) {
  const h = ((rx - ry) / (rx + ry)) ** 2
  return Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)))
}

const ORBITS = [
  { id: 'a', rx: 46, ry: 13, tilt: -18 },
  { id: 'b', rx: 41, ry: 16, tilt: 58 },
  { id: 'c', rx: 44, ry: 20, tilt: 106 },
].map((orbit) => ({ ...orbit, perimeter: ellipsePerimeter(orbit.rx, orbit.ry) }))

// Below this size the core is too small to read as a face, so it stays a plain lit sphere.
const CHARACTER_MIN_SIZE = 48

// Props are a few pixels tall on the smallest orb, so they only show up where they can be read.
const PROPS_MIN_SIZE = 72

type OrbGesture =
  | 'wave'
  | 'yoo'
  | 'dab'
  | 'highfive'
  | 'dance'
  | 'code'
  | 'laugh'
  | 'cool'
  | 'nod'
  | 'scan'
  | 'tickle'
  | 'wink'
  | 'shrug'
  | 'think'
  | 'thumbsup'
  | 'doze'
  | 'peek'
  | 'hop'
  | 'roll'
  | 'stretch'
  | 'hum'
  | 'spark'
  | 'cycle'
  | 'gym'
  | 'read'
  | 'swim'
  | 'piano'
  | 'guitar'
  | 'whistle'
  | 'heart'

const GESTURE_MS: Record<OrbGesture, number> = {
  wave: 1400,
  yoo: 1300,
  dab: 1400,
  highfive: 1400,
  dance: 2400,
  code: 3300,
  laugh: 1700,
  cool: 1600,
  nod: 1200,
  scan: 1600,
  tickle: 1150,
  wink: 1100,
  shrug: 1500,
  think: 1900,
  thumbsup: 1500,
  doze: 2400,
  peek: 2000,
  hop: 1600,
  roll: 1800,
  stretch: 2100,
  hum: 2300,
  spark: 1700,
  cycle: 3400,
  gym: 3000,
  read: 3200,
  swim: 3400,
  piano: 3200,
  guitar: 3200,
  whistle: 2700,
  heart: 3400,
}

// Small beats it runs on its own while idling.
const IDLE_GESTURES: OrbGesture[] = [
  'cool',
  'nod',
  'scan',
  'wink',
  'think',
  'shrug',
  'yoo',
  'laugh',
  'peek',
  'roll',
  'hum',
  'spark',
  'stretch',
  'doze',
]

// The showy numbers: props, instruments and big body language. These play both on
// their own (they share the idle loop) and on every click.
const SHOWCASE_GESTURES: OrbGesture[] = [
  'wave',
  'dab',
  'highfive',
  'dance',
  'code',
  'cycle',
  'gym',
  'read',
  'swim',
  'piano',
  'guitar',
  'whistle',
  'heart',
  'thumbsup',
  'hop',
  'laugh',
  'shrug',
  'peek',
  'roll',
  'stretch',
  'spark',
  'hum',
]

// Gaze targets (fractions of the look range) it glances at when its eyes wander.
const GLANCE_TARGETS: ReadonlyArray<readonly [number, number]> = [
  [-0.95, -0.15],
  [0.95, -0.1],
  [-0.7, 0.35],
  [0.7, 0.3],
  [0, -0.6],
]

// Tickling = back-and-forth or circular scrubbing over the orb. Course changes are summed
// within a short memory and arm a wiggle window; travel inside that window adds up to a laugh.
const TICKLE_REACH = 120
const TICKLE_DECAY_PER_MS = 0.09
const TICKLE_MAX_STEP = 50
const TICKLE_JUMP_LIMIT = 90
const TICKLE_TURN_MEMORY_MS = 260
const TICKLE_TURN_TO_ARM = 1.5
const TICKLE_WIGGLE_MS = 520
const TICKLE_COOLDOWN_MS = 3400

// Wraparound visor, centred on the sphere so the face sits on the sphere's axis.
const VISOR_PATH =
  'M24.5 39.5C33 35.5 42 33.6 50 33.6C58 33.6 67 35.5 75.5 39.5C77 42 76 47.5 72.5 50.6C67.5 54.8 58.5 55.6 53.6 52C51.6 50.4 48.4 50.4 46.4 52C41.5 55.6 32.5 54.8 27.5 50.6C24 47.5 23 42 24.5 39.5Z'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const between = (min: number, max: number) => min + Math.random() * (max - min)

// Deals gestures from a shuffled deck: every gesture in the pool shows up once before any of them
// repeats, and a fresh deck never starts with the gesture that just played.
function createDeck<T>(pool: readonly T[]) {
  let deck: T[] = []
  let last: T | null = null

  function shuffle() {
    const next = [...pool]
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[next[i], next[j]] = [next[j], next[i]]
    }
    if (next.length > 1 && next[next.length - 1] === last) {
      ;[next[0], next[next.length - 1]] = [next[next.length - 1], next[0]]
    }
    deck = next
  }

  return {
    next(): T {
      if (deck.length === 0) shuffle()
      const value = deck.pop() as T
      last = value
      return value
    },
    note(value: T) {
      last = value
    },
  }
}

function HandShapes({ className }: { className?: string }) {
  return (
    <g className={className}>
      <rect x="70.5" y="70" width="14.5" height="14" rx="6" />
      <rect x="72.4" y="60.4" width="4" height="11.8" rx="2" />
      <rect x="77.2" y="58.4" width="4" height="13.8" rx="2" />
      <rect x="82" y="60.8" width="4" height="11.4" rx="2" />
      <rect x="66.3" y="72.6" width="4" height="10.2" rx="2" transform="rotate(-30 68.3 77.7)" />
    </g>
  )
}

function Hand({ className }: { className?: string }) {
  return (
    <g className={cn('jarvis-hand', className)}>
      <HandShapes className="jarvis-hand-edge" />
      <HandShapes className="jarvis-hand-body" />
      <ellipse className="jarvis-hand-shine" cx="77" cy="76.4" rx="4.2" ry="3" />
    </g>
  )
}

export function JarvisOrb({
  state = 'idle',
  size = 72,
  className,
}: {
  state?: JarvisOrbState
  size?: number
  className?: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const rootRef = useRef<HTMLSpanElement | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const hasCharacter = size >= CHARACTER_MIN_SIZE
  const hasProps = size >= PROPS_MIN_SIZE

  useEffect(() => {
    const root = rootRef.current
    if (!root || !hasCharacter) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reducedMotion = motionQuery.matches
    const onMotionChange = () => {
      reducedMotion = motionQuery.matches
    }
    motionQuery.addEventListener('change', onMotionChange)

    const pointer = { x: 0, y: 0, movedAt: 0, seen: false }
    let inside = false
    let following = false
    let followUntil = 0
    let followCooldownUntil = 0
    let gestureNow: OrbGesture | null = null
    let gestureUntil = 0
    let gestureTimer: number | undefined
    let glanceTimer: number | undefined
    let behaviorTimer: number | undefined
    let greetTimer: number | undefined
    let aimFrame = 0
    let disposed = false

    let tickleEnergy = 0
    let tickleSampleAt = 0
    let tickleTurn = 0
    let wiggleUntil = 0
    let tickleCooldownUntil = 0
    let localX = 0
    let localY = 0
    let lastDirX = 0
    let lastDirY = 0
    let hasDir = false

    const idleDeck = createDeck(IDLE_GESTURES)
    const showDeck = createDeck(SHOWCASE_GESTURES)

    function setLook(x: number, y: number) {
      root!.style.setProperty('--jarvis-look-x', x.toFixed(3))
      root!.style.setProperty('--jarvis-look-y', y.toFixed(3))
    }

    function aimAtPointer() {
      const rect = root!.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const reach = Math.max(rect.width * 1.5, 220)
      const x = clamp((pointer.x - (rect.left + rect.width / 2)) / reach, -1, 1)
      const y = clamp((pointer.y - (rect.top + rect.height / 2)) / (reach * 0.75), -1, 1)
      setLook(x, y)
    }

    function requestAim() {
      if (aimFrame) return
      aimFrame = window.requestAnimationFrame(() => {
        aimFrame = 0
        if (following && !inside) aimAtPointer()
      })
    }

    function play(next: OrbGesture) {
      window.clearTimeout(gestureTimer)
      if (gestureNow === next) {
        root!.removeAttribute('data-gesture')
        void root!.offsetWidth
      }
      gestureNow = next
      idleDeck.note(next)
      showDeck.note(next)
      root!.setAttribute('data-gesture', next)
      gestureUntil = performance.now() + GESTURE_MS[next]
      gestureTimer = window.setTimeout(() => {
        gestureNow = null
        root!.removeAttribute('data-gesture')
        // Getting tickled always ends in a laugh once the squirming stops.
        if (next === 'tickle' && stateRef.current === 'idle') play('laugh')
      }, GESTURE_MS[next])
    }

    function follow(next: boolean) {
      if (following === next) return
      following = next
      if (next) {
        root!.setAttribute('data-following', 'true')
      } else {
        root!.removeAttribute('data-following')
        if (!inside) setLook(0, 0)
      }
    }

    function glance() {
      window.clearTimeout(glanceTimer)
      const [x, y] = GLANCE_TARGETS[Math.floor(Math.random() * GLANCE_TARGETS.length)]
      setLook(x, y)
      glanceTimer = window.setTimeout(() => {
        glanceTimer = undefined
        if (!following && !inside) setLook(0, 0)
      }, between(900, 1600))
    }

    function aimFromLocal(event: PointerEvent) {
      const rect = root!.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1)
      const y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1)
      setLook(x, y)
    }

    function onWindowPointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.movedAt = performance.now()
      pointer.seen = true
      if (following && !inside) requestAim()
    }

    function resetWiggle() {
      tickleEnergy = 0
      tickleTurn = 0
      wiggleUntil = 0
      hasDir = false
    }

    function onOrbPointerEnter(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      inside = true
      localX = event.clientX
      localY = event.clientY
      tickleSampleAt = performance.now()
      resetWiggle()
      aimFromLocal(event)
    }

    function onOrbPointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      if (!inside) onOrbPointerEnter(event)
      aimFromLocal(event)

      const now = performance.now()
      const elapsed = Math.max(0, now - tickleSampleAt)
      const dx = event.clientX - localX
      const dy = event.clientY - localY
      const travel = Math.hypot(dx, dy)
      localX = event.clientX
      localY = event.clientY
      tickleSampleAt = now

      tickleEnergy = Math.max(0, tickleEnergy - elapsed * TICKLE_DECAY_PER_MS)
      tickleTurn *= Math.exp(-elapsed / TICKLE_TURN_MEMORY_MS)

      if (travel > 0 && travel <= TICKLE_JUMP_LIMIT) {
        const nx = dx / travel
        const ny = dy / travel
        if (hasDir) {
          const turn = Math.abs(Math.atan2(lastDirX * ny - lastDirY * nx, lastDirX * nx + lastDirY * ny))
          tickleTurn += turn
          if (tickleTurn >= TICKLE_TURN_TO_ARM && now >= wiggleUntil) wiggleUntil = now + TICKLE_WIGGLE_MS
        }
        lastDirX = nx
        lastDirY = ny
        hasDir = true
      } else if (travel > TICKLE_JUMP_LIMIT) {
        hasDir = false
      }

      if (now < wiggleUntil) tickleEnergy += Math.min(travel, TICKLE_MAX_STEP)

      if (
        tickleEnergy >= TICKLE_REACH &&
        gestureNow !== 'tickle' &&
        now >= tickleCooldownUntil &&
        stateRef.current === 'idle'
      ) {
        resetWiggle()
        // The squirm is followed by a laugh, so hold the next tickle until both have played.
        tickleCooldownUntil = now + TICKLE_COOLDOWN_MS
        play('tickle')
      }
    }

    function onOrbPointerLeave() {
      inside = false
      resetWiggle()
      if (following) requestAim()
      else setLook(0, 0)
    }

    function onOrbPointerDown(event: PointerEvent) {
      if (event.button !== 0) return
      resetWiggle()
      play(showDeck.next())
    }

    function schedule(delay: number) {
      window.clearTimeout(behaviorTimer)
      behaviorTimer = window.setTimeout(behave, delay)
    }

    // Autonomy loop: attention drifts between the cursor and its own little bits.
    function behave() {
      if (disposed) return
      if (reducedMotion || document.hidden || stateRef.current !== 'idle') {
        if (reducedMotion && following) follow(false)
        schedule(between(1600, 2400))
        return
      }

      const now = performance.now()

      // A number in progress gets the room to finish before the next cue, which the
      // long ones (the props run three seconds and change) need.
      if (gestureNow !== null) {
        schedule(Math.max(500, gestureUntil - now + between(650, 1150)))
        return
      }

      const cursorLive = pointer.seen && now - pointer.movedAt < 1500

      if (following && now >= followUntil) {
        follow(false)
        followCooldownUntil = now + between(900, 2200)
        if (!inside && gestureNow === null && Math.random() < 0.6) play(idleDeck.next())
      }

      if (
        !following &&
        !inside &&
        cursorLive &&
        now >= followCooldownUntil &&
        gestureNow === null &&
        Math.random() < 0.8
      ) {
        followUntil = now + between(4200, 8500)
        follow(true)
        requestAim()
      }

      if (!following && !inside && gestureNow === null) {
        if (Math.random() < 0.58) play(showDeck.next())
        else if (Math.random() < 0.72) play(idleDeck.next())
        else glance()
      }

      schedule(between(2100, 3600))
    }

    window.addEventListener('pointermove', onWindowPointerMove, { passive: true })
    root.addEventListener('pointerenter', onOrbPointerEnter)
    root.addEventListener('pointermove', onOrbPointerMove)
    root.addEventListener('pointerleave', onOrbPointerLeave)
    root.addEventListener('pointercancel', onOrbPointerLeave)
    root.addEventListener('pointerdown', onOrbPointerDown)

    greetTimer = window.setTimeout(() => {
      if (!reducedMotion && stateRef.current === 'idle' && gestureNow === null) {
        showDeck.note('wave')
        play('wave')
      }
    }, 900)
    schedule(between(2200, 3200))

    return () => {
      disposed = true
      window.clearTimeout(gestureTimer)
      window.clearTimeout(glanceTimer)
      window.clearTimeout(behaviorTimer)
      window.clearTimeout(greetTimer)
      if (aimFrame) window.cancelAnimationFrame(aimFrame)
      motionQuery.removeEventListener('change', onMotionChange)
      window.removeEventListener('pointermove', onWindowPointerMove)
      root.removeEventListener('pointerenter', onOrbPointerEnter)
      root.removeEventListener('pointermove', onOrbPointerMove)
      root.removeEventListener('pointerleave', onOrbPointerLeave)
      root.removeEventListener('pointercancel', onOrbPointerLeave)
      root.removeEventListener('pointerdown', onOrbPointerDown)
      root.removeAttribute('data-gesture')
      root.removeAttribute('data-following')
    }
  }, [hasCharacter])

  return (
    <span
      ref={rootRef}
      aria-hidden
      data-state={state}
      data-character={hasCharacter ? 'true' : undefined}
      className={cn('jarvis-orb', className)}
      style={{ width: size, height: size, '--jarvis-size': `${size}px` } as CSSProperties}
    >
      <span className="jarvis-aura" />

      <span className="jarvis-sphere">
        {hasCharacter && (
          <svg className="jarvis-shell" viewBox="0 0 100 100" fill="none" aria-hidden>
            {hasProps && (
              <g className="jarvis-globe">
                <circle className="jarvis-globe-rim" cx="50" cy="50" r="40" />
                {GLOBE_MERIDIANS.map((rx) => (
                  <ellipse key={rx} className="jarvis-globe-line" cx="50" cy="50" rx={rx} ry="40" />
                ))}
                {GLOBE_PARALLELS.map(({ cy, rx, ry }) => (
                  <ellipse key={cy} className="jarvis-globe-line" cx="50" cy={cy} rx={rx} ry={ry} />
                ))}
              </g>
            )}

            {(hasProps ? ORBITS : ORBITS.slice(0, 1)).map(({ id, rx, ry, tilt, perimeter }) => (
              <g key={id} className={cn('jarvis-orbit', `jarvis-orbit-${id}`)}>
                <ellipse
                  className="jarvis-orbit-line"
                  cx="50"
                  cy="50"
                  rx={rx}
                  ry={ry}
                  transform={`rotate(${tilt} 50 50)`}
                />
                <ellipse
                  className="jarvis-orbit-dot"
                  cx="50"
                  cy="50"
                  rx={rx}
                  ry={ry}
                  transform={`rotate(${tilt} 50 50)`}
                  style={
                    {
                      strokeDasharray: `0.01 ${perimeter}`,
                      '--jarvis-perimeter': perimeter,
                    } as CSSProperties
                  }
                />
              </g>
            ))}
          </svg>
        )}

        <span className="jarvis-core-halo" />
        <span className="jarvis-core-band" />
        <span className="jarvis-core">
          {hasProps && <OrbProps uid={uid} />}
          {hasCharacter && (
            <svg className="jarvis-face" viewBox="0 0 100 100" fill="none" aria-hidden>
              <defs>
                <linearGradient id={`${uid}-visor`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2f4c3c" />
                  <stop offset="0.42" stopColor="#0b1a13" />
                  <stop offset="1" stopColor="#030a07" />
                </linearGradient>
                <linearGradient id={`${uid}-glint`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <clipPath id={`${uid}-visor-clip`}>
                  <path d={VISOR_PATH} />
                </clipPath>
              </defs>

              <g className="jarvis-look">
                <g className="jarvis-face-idle">
                  <g className="jarvis-head">
                    <path className="jarvis-brow jarvis-brow-left" d="M31 30.6Q38.6 26.4 46.6 29.6" />
                    <path className="jarvis-brow jarvis-brow-right" d="M53.4 29.6Q61.4 26.4 69 30.6" />

                    <path className="jarvis-visor" d={VISOR_PATH} fill={`url(#${uid}-visor)`} />
                    <g clipPath={`url(#${uid}-visor-clip)`}>
                      <path
                        className="jarvis-visor-rim"
                        d="M25.5 39.6C33 36.2 41.5 34.4 50 34.4C58.5 34.4 67 36.2 74.5 39.6"
                      />
                      <path className="jarvis-visor-streak" d="M30.4 50.8L38.8 36.4L44 36.4L35.6 50.8Z" />
                      <path
                        className="jarvis-visor-streak jarvis-visor-streak-dim"
                        d="M42 52.2L49.2 38.8L51.5 38.8L44.3 52.2Z"
                      />
                      <rect
                        className="jarvis-glint"
                        x="0"
                        y="24"
                        width="11"
                        height="40"
                        fill={`url(#${uid}-glint)`}
                      />
                      <rect
                        className="jarvis-glint jarvis-glint-hover"
                        x="0"
                        y="24"
                        width="9"
                        height="40"
                        fill={`url(#${uid}-glint)`}
                      />

                      <g className="jarvis-eyes">
                        <rect
                          className="jarvis-eye jarvis-eye-left"
                          x="35.4"
                          y="39"
                          width="9.6"
                          height="12.4"
                          rx="4.8"
                        />
                        <rect
                          className="jarvis-eye jarvis-eye-right"
                          x="55"
                          y="39"
                          width="9.6"
                          height="12.4"
                          rx="4.8"
                        />
                      </g>

                      <rect className="jarvis-scan" x="0" y="26" width="3.4" height="34" rx="1.7" />
                    </g>

                    <path className="jarvis-mouth" d="M41 66.4Q51.4 74.6 63.4 65.4" />
                    <path className="jarvis-mouth-open" d="M41.4 64.8Q51.4 79.2 62 64.8Q51.4 68.4 41.4 64.8Z" />
                  </g>
                </g>
              </g>

              <g transform="translate(3 1)">
                <Hand className="jarvis-hand-right" />
              </g>
              <g transform="translate(100 0) scale(-1 1)">
                <g transform="translate(3 1)">
                  <Hand className="jarvis-hand-left" />
                </g>
              </g>

              <g className="jarvis-dab-arm">
                <rect className="jarvis-dab-arm-edge" x="44" y="44" width="56" height="14" rx="7" />
                <rect className="jarvis-dab-arm-body" x="45.5" y="45.5" width="53" height="11" rx="5.5" />
              </g>
            </svg>
          )}
          {hasProps && <OrbEmotes />}
        </span>
      </span>

      <span className="jarvis-sweep" />
      <span className="jarvis-sweep jarvis-sweep-slow" />

      <svg className="jarvis-ticks" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="47" stroke="currentColor" strokeWidth="1.2" strokeDasharray="0.7 3.9" />
      </svg>
      <svg className="jarvis-ticks-inner" viewBox="0 0 100 100" fill="none">
        <circle
          cx="50"
          cy="50"
          r="41.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeDasharray="1.5 4.7"
          strokeLinecap="round"
        />
      </svg>

      {state === 'thinking' && <span className="jarvis-arc" />}

      {state === 'speaking' && (
        <span className="jarvis-voice">
          <span />
          <span />
          <span />
          <span />
          <span />
        </span>
      )}
    </span>
  )
}
