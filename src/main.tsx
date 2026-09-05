import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CartProvider } from './lib/CartContext'
import { applyRotatingBackground } from './lib/background'
import './index.css'
import App from './App.tsx'

applyRotatingBackground()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CartProvider>
      <App />
    </CartProvider>
  </StrictMode>,
)
