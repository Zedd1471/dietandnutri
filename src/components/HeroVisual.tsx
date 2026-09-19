import { useEffect, useRef } from 'react'
import type { MouseEvent } from 'react'
import bowlImg from '../assets/Bowl.png'

export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null)
  const idle = useRef(true)
  const raf = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let angle = 0
    function float() {
      if (!idle.current) return
      angle += 0.018
      el.style.setProperty('--bowl-y', `${Math.sin(angle) * 5}px`)
      el.style.setProperty('--bowl-rY', `${Math.sin(angle * 0.7) * 1.2}deg`)
      el.style.setProperty('--bowl-rX', '0deg')
      raf.current = requestAnimationFrame(float)
    }
    raf.current = requestAnimationFrame(float)
    return () => cancelAnimationFrame(raf.current)
  }, [])

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const nx = px - 0.5
    const ny = py - 0.5

    idle.current = false
    cancelAnimationFrame(raf.current)

    el.style.setProperty('--bowl-rY', `${nx * 8}deg`)
    el.style.setProperty('--bowl-rX', `${ny * -6}deg`)
    el.style.setProperty('--bowl-y', '0px')
    el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-opacity', '1')

    el.style.setProperty('--leaf-1-x', `${nx * 22}px`)
    el.style.setProperty('--leaf-1-y', `${ny * 16}px`)
    el.style.setProperty('--leaf-1-r', `${12 + nx * 10}deg`)
    el.style.setProperty('--leaf-2-x', `${nx * -18}px`)
    el.style.setProperty('--leaf-2-y', `${ny * 24}px`)
    el.style.setProperty('--leaf-2-r', `${-18 + nx * -8}deg`)
    el.style.setProperty('--leaf-3-x', `${nx * 28}px`)
    el.style.setProperty('--leaf-3-y', `${ny * -14}px`)
    el.style.setProperty('--leaf-3-r', `${25 + nx * 12}deg`)
    el.style.setProperty('--leaf-4-x', `${nx * -24}px`)
    el.style.setProperty('--leaf-4-y', `${ny * -20}px`)
    el.style.setProperty('--leaf-4-r', `${8 + nx * 6}deg`)
  }

  function handleLeave() {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--glare-opacity', '0')
    el.style.setProperty('--leaf-1-x', '0px')
    el.style.setProperty('--leaf-1-y', '0px')
    el.style.setProperty('--leaf-1-r', '12deg')
    el.style.setProperty('--leaf-2-x', '0px')
    el.style.setProperty('--leaf-2-y', '0px')
    el.style.setProperty('--leaf-2-r', '-18deg')
    el.style.setProperty('--leaf-3-x', '0px')
    el.style.setProperty('--leaf-3-y', '0px')
    el.style.setProperty('--leaf-3-r', '25deg')
    el.style.setProperty('--leaf-4-x', '0px')
    el.style.setProperty('--leaf-4-y', '0px')
    el.style.setProperty('--leaf-4-r', '8deg')
    idle.current = true
    raf.current = requestAnimationFrame(() => {})
  }

  return (
    <div
      ref={ref}
      className="hero-visual"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      aria-hidden="true"
    >
      <div className="leaf leaf-1" />
      <div className="leaf leaf-2" />
      <div className="leaf leaf-3" />
      <div className="leaf leaf-4" />
      <div className="bowl">
        <img src={bowlImg} alt="Healthy meal bowl" />
        <div className="bowl-glare" />
      </div>
    </div>
  )
}
