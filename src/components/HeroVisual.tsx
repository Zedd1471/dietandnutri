import { useRef } from 'react'
import type { MouseEvent } from 'react'
import { motion, useMotionValue, useSpring, useTransform, useAnimationFrame } from 'framer-motion'
import bowlImg from '../assets/Bowl.png'

const STIFFNESS = 150
const DAMPING = 15
const STIFFNESS_LEAVES = 120
const DAMPING_LEAVES = 18

function useSpringValue(target: ReturnType<typeof useMotionValue>, stiffness: number, damping: number) {
  return useSpring(target, { stiffness, damping })
}

export function HeroVisual() {
  const containerRef = useRef<HTMLDivElement>(null)
  const idleAngle = useMotionValue(0)
  const isHovering = useMotionValue(0)

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  const smoothX = useSpring(mouseX, { stiffness: STIFFNESS, damping: DAMPING })
  const smoothY = useSpring(mouseY, { stiffness: STIFFNESS, damping: DAMPING })

  const bowlRotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8])
  const bowlRotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6])

  const leaf1X = useSpring(useTransform(smoothX, [-0.5, 0.5], [-22, 22]), { stiffness: STIFFNESS_LEAVES, damping: DAMPING_LEAVES })
  const leaf1Y = useSpring(useTransform(smoothY, [-0.5, 0.5], [-16, 16]), { stiffness: STIFFNESS_LEAVES, damping: DAMPING_LEAVES })
  const leaf1R = useSpring(useTransform(smoothX, [-0.5, 0.5], [2, 22]), { stiffness: STIFFNESS_LEAVES, damping: DAMPING_LEAVES })

  const leaf2X = useSpring(useTransform(smoothX, [-0.5, 0.5], [18, -18]), { stiffness: 110, damping: 20 })
  const leaf2Y = useSpring(useTransform(smoothY, [-0.5, 0.5], [-24, 24]), { stiffness: 110, damping: 20 })
  const leaf2R = useSpring(useTransform(smoothX, [-0.5, 0.5], [-10, -26]), { stiffness: 110, damping: 20 })

  const leaf3X = useSpring(useTransform(smoothX, [-0.5, 0.5], [-28, 28]), { stiffness: 130, damping: 16 })
  const leaf3Y = useSpring(useTransform(smoothY, [-0.5, 0.5], [14, -14]), { stiffness: 130, damping: 16 })
  const leaf3R = useSpring(useTransform(smoothX, [-0.5, 0.5], [19, 31]), { stiffness: 130, damping: 16 })

  const leaf4X = useSpring(useTransform(smoothX, [-0.5, 0.5], [24, -24]), { stiffness: 100, damping: 22 })
  const leaf4Y = useSpring(useTransform(smoothY, [-0.5, 0.5], [20, -20]), { stiffness: 100, damping: 22 })
  const leaf4R = useSpring(useTransform(smoothX, [-0.5, 0.5], [5, 11]), { stiffness: 100, damping: 22 })

  const bowlScale = useSpring(1, { stiffness: 200, damping: 20 })
  const glareOpacity = useSpring(0, { stiffness: 150, damping: 25 })
  const glareX = useMotionValue('50%')
  const glareY = useMotionValue('50%')

  useAnimationFrame((_, delta) => {
    if (isHovering.get()) return
    idleAngle.set(idleAngle.get() + delta * 0.0018)
    const a = idleAngle.get()
    mouseX.set(Math.sin(a * 0.7) * 0.075)
    mouseY.set(Math.sin(a) * 0.06)
  })

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    isHovering.set(1)
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    mouseX.set(px - 0.5)
    mouseY.set(py - 0.5)
    glareX.set(`${(px * 100).toFixed(1)}%`)
    glareY.set(`${(py * 100).toFixed(1)}%`)
    glareOpacity.set(1)
    bowlScale.set(1.02)
  }

  function handleLeave() {
    isHovering.set(0)
    mouseX.set(0)
    mouseY.set(0)
    glareOpacity.set(0)
    bowlScale.set(1)
  }

  return (
    <div
      ref={containerRef}
      className="hero-visual"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      aria-hidden="true"
    >
      <motion.div className="leaf leaf-1" style={{ x: leaf1X, y: leaf1Y, rotate: leaf1R }} />
      <motion.div className="leaf leaf-2" style={{ x: leaf2X, y: leaf2Y, rotate: leaf2R }} />
      <motion.div className="leaf leaf-3" style={{ x: leaf3X, y: leaf3Y, rotate: leaf3R }} />
      <motion.div className="leaf leaf-4" style={{ x: leaf4X, y: leaf4Y, rotate: leaf4R }} />

      <motion.div
        className="bowl"
        style={{
          rotateY: bowlRotateY,
          rotateX: bowlRotateX,
          scale: bowlScale,
        }}
      >
        <img src={bowlImg} alt="Healthy meal bowl" />
        <motion.div
          className="bowl-glare"
          style={{
            opacity: glareOpacity,
            background: useTransform(
              [glareX, glareY],
              ([x, y]) => `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.4), transparent 55%)`
            ),
          }}
        />
      </motion.div>
    </div>
  )
}
