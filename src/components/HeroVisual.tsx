import { useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import bowlImg from '../assets/Bowl.png'

interface Offset {
  x: number
  y: number
}

export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null)
  const [off, setOff] = useState<Offset>({ x: 0, y: 0 })

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setOff({
      x: (e.clientX - rect.left) / rect.width - 0.5,
      y: (e.clientY - rect.top) / rect.height - 0.5,
    })
  }

  return (
    <div
      ref={ref}
      className="hero-visual"
      onMouseMove={handleMove}
      onMouseLeave={() => setOff({ x: 0, y: 0 })}
      aria-hidden="true"
    >
      {/* Floating leaves */}
      <div
        className="leaf leaf-1"
        style={{ transform: `translate3d(${off.x * 20}px, ${off.y * 15}px, 0) rotate(${12 + off.x * 8}deg)` }}
      />
      <div
        className="leaf leaf-2"
        style={{ transform: `translate3d(${off.x * -15}px, ${off.y * 20}px, 0) rotate(${-18 + off.x * -6}deg)` }}
      />
      <div
        className="leaf leaf-3"
        style={{ transform: `translate3d(${off.x * 25}px, ${off.y * -12}px, 0) rotate(${25 + off.x * 10}deg)` }}
      />
      <div
        className="leaf leaf-4"
        style={{ transform: `translate3d(${off.x * -20}px, ${off.y * -18}px, 0) rotate(${8 + off.x * 5}deg)` }}
      />

      {/* Bowl image */}
      <div
        className="bowl"
        style={{
          transform: `perspective(1000px) rotateY(${off.x * 6}deg) rotateX(${off.y * -6}deg)`,
        }}
      >
        <img src={bowlImg} alt="Healthy meal bowl" />
      </div>
    </div>
  )
}
