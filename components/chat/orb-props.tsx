import type { CSSProperties } from 'react'

const BOOK_LEFT = 'M50 74C44.5 71.2 34.5 69.8 25 71.2V95.2C34.5 93.8 44.5 95.2 50 98Z'
const BOOK_RIGHT = 'M50 74C55.5 71.2 65.5 69.8 75 71.2V95.2C65.5 93.8 55.5 95.2 50 98Z'
const BOOK_LINES = [
  'M30 79H44M30 82.6H43M30 86.2H44M30 89.8H40',
  'M56 79H70M57 82.6H70M56 86.2H70M58 89.8H68',
]

const LAPTOP_BASE = 'M21 76H79L84.5 86.8A1.6 1.6 0 0 1 83 89H17A1.6 1.6 0 0 1 15.5 86.8Z'
const LAPTOP_DECK = 'M23 78H77L80.4 86.2H19.6Z'
const LAPTOP_LID = { x: 27, y: 44, width: 46, height: 32, rx: 3.5 }
const LAPTOP_SCREEN = { x: 30.5, y: 47.5, width: 39, height: 25, rx: 2 }
const CODE_LINES = [
  { x: 33, y: 51, width: 11 },
  { x: 36, y: 55.2, width: 17 },
  { x: 36, y: 59.4, width: 9 },
  { x: 39, y: 63.6, width: 20 },
  { x: 36, y: 67.8, width: 13 },
]

const BIKE_WHEELS = [24, 76]
const BIKE_FRAME = 'M24 82L40 60L66 62L48 82ZM66 62L76 82M66 62V54M56 54H74M40 60L38 55.5'

const WHITE_KEYS = [0, 1, 2, 3, 4, 5, 6, 7]
const BLACK_KEYS = [0, 1, 3, 4, 5, 7]

const GUITAR_BODY =
  'M-31 0C-31 -8.6 -25.6 -13 -19 -13C-12.8 -13 -10.6 -9.2 -7.8 -9.1C-5.2 -9 -4 -12 0 -12C7.6 -12 12 -6.8 11.6 0C12 6.8 7.6 12 0 12C-4 12 -5.2 9 -7.8 9.1C-10.6 9.2 -12.8 13 -19 13C-25.6 13 -31 8.6 -31 0Z'
const GUITAR_STRINGS = 'M-24 -2.2H37M-24 -0.7H37M-24 0.7H37M-24 2.2H37'

const WAVE_PATH = 'M-48 82Q-36 76 -24 82T0 82T24 82T48 82T72 82T96 82T120 82T144 82V118H-48Z'

const HEART_PATH =
  'M50 44C46.5 40.5 33 33 33 23.5C33 17 39.5 14 45.6 17.4C47.6 18.5 50 21.2 50 21.2C50 21.2 52.4 18.5 54.4 17.4C60.5 14 67 17 67 23.5C67 33 53.5 40.5 50 44Z'
const HEART_SHINE = 'M39.6 23.6C40.8 19.9 44.2 18 47.4 18.8C44.6 20 42.4 22 41.4 25Z'
const SMALL_HEART_PATH =
  'M0 4C-1.6 2.4 -6 -0.6 -6 -4C-6 -6.6 -3.2 -7.8 -0.8 -6.3C-0.3 -6 0 -5.4 0 -5.4C0 -5.4 0.3 -6 0.8 -6.3C3.2 -7.8 6 -6.6 6 -4C6 -0.6 1.6 2.4 0 4Z'

const WHISTLE_NOTES = [
  { x: 62, y: 64, delay: 0 },
  { x: 66, y: 58, delay: 0.38 },
  { x: 71, y: 66, delay: 0.76 },
  { x: 75, y: 54, delay: 1.14 },
]

const PIANO_NOTES = [
  { x: 21, y: 74, delay: 0.5 },
  { x: 83, y: 72, delay: 0.85 },
  { x: 16, y: 58, delay: 1.2 },
  { x: 87, y: 56, delay: 1.55 },
]

function DumbbellShapes({ className }: { className?: string }) {
  return (
    <g className={className}>
      <rect x="-16" y="-2.8" width="32" height="5.6" rx="2.8" />
      <rect x="-20.5" y="-8.6" width="7.6" height="17.2" rx="2.6" />
      <rect x="12.9" y="-8.6" width="7.6" height="17.2" rx="2.6" />
      <rect x="-13.2" y="-6.2" width="4" height="12.4" rx="1.6" />
      <rect x="9.2" y="-6.2" width="4" height="12.4" rx="1.6" />
    </g>
  )
}

function NoteShapes() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="3" ry="2.3" transform="rotate(-20)" />
      <rect x="2.1" y="-9.4" width="1.4" height="9.4" rx="0.7" />
      <path d="M2.1 -9.4C4.9 -8.7 6.3 -7.3 6.3 -4.8C5.2 -6.3 3.9 -7 2.1 -7.2Z" />
    </>
  )
}

// Everything the orb holds or stands in. Drawn in the same 100x100 space as the
// face so each piece scales with the core, and layered behind the face so the
// hands in the face SVG land on top of whatever it is gripping.
export function OrbProps({ uid }: { uid: string }) {
  return (
    <svg className="jarvis-props" viewBox="0 0 100 100" fill="none" aria-hidden>
      <defs>
        <linearGradient id={`${uid}-screen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24483a" />
          <stop offset="0.45" stopColor="#0b1a13" />
          <stop offset="1" stopColor="#030a07" />
        </linearGradient>
        <clipPath id={`${uid}-core-clip`}>
          <circle cx="50" cy="50" r="49.6" />
        </clipPath>
      </defs>

      <g className="jarvis-prop jarvis-laptop">
        <g className="jarvis-prop-edge">
          <path d={LAPTOP_BASE} />
        </g>
        <g className="jarvis-prop-body">
          <path d={LAPTOP_DECK} />
        </g>
        <rect className="jarvis-prop-dark" x="26" y="80.4" width="48" height="3.4" rx="1.6" />
        <rect className="jarvis-prop-dark" x="43.5" y="85" width="13" height="2" rx="1" />
        <g className="jarvis-laptop-lid">
          <g className="jarvis-prop-edge">
            <rect {...LAPTOP_LID} />
          </g>
          <g className="jarvis-prop-body">
            <rect {...LAPTOP_LID} />
          </g>
          <rect {...LAPTOP_SCREEN} fill={`url(#${uid}-screen)`} />
          <g className="jarvis-laptop-code">
            {CODE_LINES.map((line, index) => (
              <rect key={index} x={line.x} y={line.y} width={line.width} height="2.6" rx="1.3" />
            ))}
          </g>
        </g>
      </g>

      <g className="jarvis-prop jarvis-bike">
        {BIKE_WHEELS.map((cx) => (
          <g key={cx}>
            <circle className="jarvis-bike-tire" cx={cx} cy="82" r="13.2" />
            <circle className="jarvis-bike-rim" cx={cx} cy="82" r="10.8" />
            <g className="jarvis-bike-spin">
              <path className="jarvis-bike-spoke" d={`M${cx - 9.8} 82H${cx + 9.8}M${cx} 72.2V91.8`} />
              <circle className="jarvis-bike-hub" cx={cx} cy="82" r="2.1" />
            </g>
          </g>
        ))}
        <g className="jarvis-bike-frame-edge">
          <path d={BIKE_FRAME} />
        </g>
        <g className="jarvis-bike-frame-body">
          <path d={BIKE_FRAME} />
        </g>
        <ellipse className="jarvis-prop-body" cx="37" cy="55" rx="7.5" ry="2.4" />
        <circle className="jarvis-bike-ring" cx="48" cy="82" r="4" />
        <g className="jarvis-bike-crank">
          <path d="M48 82H56M48 82H40" />
        </g>
      </g>

      <g className="jarvis-prop jarvis-dumbbells">
        <g transform="translate(78 77)">
          <g className="jarvis-dumbbell">
            <DumbbellShapes className="jarvis-prop-edge" />
            <DumbbellShapes className="jarvis-prop-body" />
          </g>
        </g>
        <g transform="translate(22 77) scale(-1 1)">
          <g className="jarvis-dumbbell">
            <DumbbellShapes className="jarvis-prop-edge" />
            <DumbbellShapes className="jarvis-prop-body" />
          </g>
        </g>
      </g>

      <g className="jarvis-prop jarvis-book">
        <g className="jarvis-prop-edge">
          <path d={BOOK_LEFT} />
          <path d={BOOK_RIGHT} />
        </g>
        <g className="jarvis-prop-body">
          <path d={BOOK_LEFT} />
          <path d={BOOK_RIGHT} />
        </g>
        <path className="jarvis-book-spine" d="M50 74V98" />
        <g className="jarvis-book-lines">
          {BOOK_LINES.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <path className="jarvis-book-page" d={BOOK_RIGHT} />
      </g>

      <g clipPath={`url(#${uid}-core-clip)`}>
        <g className="jarvis-prop jarvis-water">
          <g className="jarvis-wave jarvis-wave-back">
            <path d={WAVE_PATH} transform="translate(0 -10)" />
          </g>
          <g className="jarvis-wave jarvis-wave-mid">
            <path d={WAVE_PATH} transform="translate(-12 -4)" />
          </g>
          <g className="jarvis-wave jarvis-wave-front">
            <path d={WAVE_PATH} transform="translate(-24 3)" />
          </g>
        </g>
      </g>

      <g className="jarvis-prop jarvis-piano">
        <g className="jarvis-prop-edge">
          <rect x="17" y="75" width="66" height="17" rx="3.4" />
        </g>
        <g className="jarvis-prop-body">
          <rect x="17" y="75" width="66" height="17" rx="3.4" />
        </g>
        <g className="jarvis-piano-keys">
          {WHITE_KEYS.map((index) => (
            <rect key={index} x={20.5 + index * 7.4} y="78.4" width="6.9" height="10.6" rx="1" />
          ))}
        </g>
        <g className="jarvis-piano-blacks">
          {BLACK_KEYS.map((index) => (
            <rect key={index} x={22.2 + index * 7.4} y="78.4" width="3.6" height="6.4" rx="0.9" />
          ))}
        </g>
      </g>

      <g className="jarvis-prop jarvis-guitar">
        <g transform="translate(42.5 75) rotate(-33) scale(1.06)">
          <g className="jarvis-prop-edge">
            <path d={GUITAR_BODY} />
            <rect x="10" y="-3" width="26" height="6" rx="2" />
            <rect x="34" y="-5" width="9" height="10" rx="2.4" />
          </g>
          <g className="jarvis-prop-body">
            <path d={GUITAR_BODY} />
            <rect x="10" y="-3" width="26" height="6" rx="2" />
            <rect x="34" y="-5" width="9" height="10" rx="2.4" />
          </g>
          <circle className="jarvis-prop-dark" cx="-15" cy="0" r="5.2" />
          <circle className="jarvis-guitar-ring" cx="-15" cy="0" r="6" />
          <rect className="jarvis-prop-dark" x="-27" y="-4.4" width="4" height="8.8" rx="1.4" />
          <path className="jarvis-guitar-strings" d={GUITAR_STRINGS} />
          <circle className="jarvis-guitar-pegs" cx="39.6" cy="-3.2" r="1.3" />
          <circle className="jarvis-guitar-pegs" cx="39.6" cy="0" r="1.3" />
          <circle className="jarvis-guitar-pegs" cx="39.6" cy="3.2" r="1.3" />
        </g>
      </g>

      <g className="jarvis-prop jarvis-heart">
        <path className="jarvis-heart-edge" d={HEART_PATH} />
        <path className="jarvis-heart-fill" d={HEART_PATH} />
        <path className="jarvis-heart-shine" d={HEART_SHINE} />
      </g>
      <g transform="translate(23 60)">
        <g className="jarvis-prop jarvis-heart-small jarvis-heart-small-a">
          <path className="jarvis-heart-edge" d={SMALL_HEART_PATH} />
          <path className="jarvis-heart-fill" d={SMALL_HEART_PATH} />
        </g>
      </g>
      <g transform="translate(79 68)">
        <g className="jarvis-prop jarvis-heart-small jarvis-heart-small-b">
          <path className="jarvis-heart-edge" d={SMALL_HEART_PATH} />
          <path className="jarvis-heart-fill" d={SMALL_HEART_PATH} />
        </g>
      </g>
    </svg>
  )
}

// Notes float in front of the face, so they live in their own layer after it.
export function OrbEmotes() {
  return (
    <svg className="jarvis-props jarvis-emotes" viewBox="0 0 100 100" fill="none" aria-hidden>
      <g className="jarvis-emote jarvis-whistle-notes">
        {WHISTLE_NOTES.map(({ x, y, delay }) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <g className="jarvis-note" style={{ animationDelay: `${delay}s` } as CSSProperties}>
              <NoteShapes />
            </g>
          </g>
        ))}
      </g>
      <g className="jarvis-emote jarvis-piano-notes">
        {PIANO_NOTES.map(({ x, y, delay }) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <g className="jarvis-note" style={{ animationDelay: `${delay}s` } as CSSProperties}>
              <NoteShapes />
            </g>
          </g>
        ))}
      </g>
    </svg>
  )
}
