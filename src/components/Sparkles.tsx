import type { CSSProperties } from 'react'

function Star() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 784.11 815.53"
      className="sparkle-star"
      aria-hidden="true"
    >
      <path d="M392.05 0c-20.9,210.08-184.06,378.41-392.05,407.78 207.96,29.37 371.12,197.68 392.05,407.74 20.93-210.06 184.09-378.37 392.05-407.74-207.98-29.38-371.16-197.69-392.06-407.78z" />
    </svg>
  )
}

interface SparkleConfig {
  size: number
  from: CSSProperties
  to: CSSProperties
  duration: number
  delay: number
}

const sparkles: SparkleConfig[] = [
  {
    size: 25,
    from: { top: '20%', left: '20%' },
    to: { top: '-80%', left: '-30%' },
    duration: 1000,
    delay: 0,
  },
  {
    size: 15,
    from: { top: '45%', left: '45%' },
    to: { top: '-25%', left: '10%' },
    duration: 1000,
    delay: 40,
  },
  {
    size: 5,
    from: { top: '40%', left: '40%' },
    to: { top: '55%', left: '25%' },
    duration: 1000,
    delay: 80,
  },
  {
    size: 8,
    from: { top: '20%', left: '40%' },
    to: { top: '30%', left: '80%' },
    duration: 800,
    delay: 20,
  },
  {
    size: 15,
    from: { top: '25%', left: '45%' },
    to: { top: '25%', left: '115%' },
    duration: 600,
    delay: 60,
  },
  {
    size: 5,
    from: { top: '5%', left: '50%' },
    to: { top: '5%', left: '60%' },
    duration: 800,
    delay: 100,
  },
]

export function Sparkles() {
  return (
    <span className="sparkles" aria-hidden="true">
      {sparkles.map((s, i) => (
        <span
          key={i}
          className="sparkle"
          style={{
            width: s.size,
            height: s.size,
            top: s.from.top,
            left: s.from.left,
            transitionDuration: `${s.duration}ms`,
            transitionDelay: `${s.delay}ms`,
            ['--sparkle-to-top' as string]: s.to.top,
            ['--sparkle-to-left' as string]: s.to.left,
          }}
        >
          <Star />
        </span>
      ))}
    </span>
  )
}
