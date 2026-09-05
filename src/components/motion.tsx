import { AnimatePresence, cubicBezier, motion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { useMemo, type ElementType, type ReactNode } from 'react'

const EASE = cubicBezier(0.22, 1, 0.36, 1)

interface RevealProps {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  as?: ElementType
}

export function Reveal({ children, delay = 0, y = 30, className = '', as = 'div' }: RevealProps) {
  const Component = useMemo(() => motion.create(as), [as])
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      {children}
    </Component>
  )
}

interface StaggerProps {
  children: ReactNode
  className?: string
  gap?: number
}

export function Stagger({ children, className = '', gap = 0.1 }: StaggerProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 26 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function HeroEntrance({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 34, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.995 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.995 }}
      transition={{ duration: 0.28, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

export function AnimatedOutlet() {
  const location = useLocation()
  // NOTE: no mode="wait" here. Waiting for the exiting page blocks the
  // entering page, and when the entering route still has a lazy chunk
  // in flight (Suspense), the transition can stall forever leaving a
  // blank page. Sync mode lets enter/exit overlap safely.
  return (
    <AnimatePresence initial={false}>
      <PageTransition key={location.pathname}>
        <Outlet />
      </PageTransition>
    </AnimatePresence>
  )
}
