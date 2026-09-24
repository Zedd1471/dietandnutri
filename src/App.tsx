import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AdminLayout, PublicLayout } from './components/layout'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ProtectedRoute } from './lib/ProtectedRoute'

const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })))
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })))
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })))
const Pricing = lazy(() => import('./pages/Pricing').then((m) => ({ default: m.Pricing })))
const Store = lazy(() => import('./pages/Store').then((m) => ({ default: m.Store })))
const OrderSuccess = lazy(() =>
  import('./pages/OrderSuccess').then((m) => ({ default: m.OrderSuccess })),
)
const Intake = lazy(() => import('./pages/Intake').then((m) => ({ default: m.Intake })))
const IntakeSuccess = lazy(() =>
  import('./pages/IntakeSuccess').then((m) => ({ default: m.IntakeSuccess })),
)
const PaymentCallback = lazy(() =>
  import('./pages/PaymentCallback').then((m) => ({ default: m.PaymentCallback })),
)
const AdminLogin = lazy(() =>
  import('./pages/admin/AdminLogin').then((m) => ({ default: m.AdminLogin })),
)
const Overview = lazy(() =>
  import('./pages/admin/Overview').then((m) => ({ default: m.Overview })),
)
const Clients = lazy(() => import('./pages/admin/Clients').then((m) => ({ default: m.Clients })))
const BuildMatrix = lazy(() =>
  import('./pages/admin/BuildMatrix').then((m) => ({ default: m.BuildMatrix })),
)
const FollowUp = lazy(() =>
  import('./pages/admin/FollowUp').then((m) => ({ default: m.FollowUp })),
)
const Products = lazy(() =>
  import('./pages/admin/Products').then((m) => ({ default: m.Products })),
)
const Orders = lazy(() =>
  import('./pages/admin/Orders').then((m) => ({ default: m.Orders })),
)
const Settings = lazy(() =>
  import('./pages/admin/Settings').then((m) => ({ default: m.Settings })),
)
const Setup = lazy(() =>
  import('./pages/admin/Setup').then((m) => ({ default: m.Setup })),
)

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading page">
      <span className="page-loader-spin" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/store" element={<Store />} />
            <Route path="/store/order/success" element={<OrderSuccess />} />
            <Route path="/intake" element={<Intake />} />
            <Route path="/intake/success" element={<IntakeSuccess />} />
            <Route path="/payment/callback" element={<PaymentCallback />} />
          </Route>

          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/setup" element={<Setup />} />

          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/overview" element={<Overview />} />
            <Route path="/admin/clients" element={<Clients />} />
            <Route path="/admin/build/:id" element={<BuildMatrix />} />
            <Route path="/admin/follow-up" element={<FollowUp />} />
            <Route path="/admin/store" element={<Products />} />
            <Route path="/admin/orders" element={<Orders />} />
            <Route path="/admin/settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Landing />} />
        </Routes>
      </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  )
}
