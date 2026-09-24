import { useRef } from 'react'
import { NavLink } from 'react-router-dom'
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'

export interface DockItem {
  title: string
  to: string
  icon: React.ReactNode
}

export function AboutIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  )
}

export function PlansIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  )
}

export function ContactIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}

export function StoreIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  )
}

function IconContainer({
  mouseX,
  title,
  to,
  icon,
}: {
  mouseX: MotionValue<number>
  title: string
  to: string
  icon: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 }
    return val - bounds.x - bounds.width / 2
  })

  const widthTransform = useTransform(distance, [-140, 0, 140], [36, 48, 36])
  const heightTransform = useTransform(distance, [-140, 0, 140], [36, 48, 36])
  const widthIcon = useTransform(distance, [-140, 0, 140], [18, 24, 18])
  const heightIcon = useTransform(distance, [-140, 0, 140], [18, 24, 18])

  const width = useSpring(widthTransform, { mass: 0.1, stiffness: 150, damping: 12 })
  const height = useSpring(heightTransform, { mass: 0.1, stiffness: 150, damping: 12 })
  const widthI = useSpring(widthIcon, { mass: 0.1, stiffness: 150, damping: 12 })
  const heightI = useSpring(heightIcon, { mass: 0.1, stiffness: 150, damping: 12 })

  return (
    <NavLink to={to} className="dock-link" aria-label={title}>
      <motion.div ref={ref} style={{ width, height }} className="dock-icon">
        <motion.div
          style={{ width: widthI, height: heightI }}
          className="dock-icon-glyph"
        >
          {icon}
        </motion.div>
      </motion.div>
      <span className="dock-label">{title}</span>
    </NavLink>
  )
}

export function FloatingDock({ items }: { items: DockItem[] }) {
  const mouseX = useMotionValue(Infinity)

  return (
    <motion.div
      className="floating-dock"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      role="navigation"
      aria-label="Primary"
    >
      {items.map((item) => (
        <IconContainer
          key={item.to}
          mouseX={mouseX}
          title={item.title}
          to={item.to}
          icon={item.icon}
        />
      ))}
    </motion.div>
  )
}
