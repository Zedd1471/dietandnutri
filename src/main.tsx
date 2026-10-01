import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CartProvider } from './lib/CartContext'
import { applyRotatingBackground } from './lib/background'
import { installButtonRipple } from './lib/ripple'
import './index.css'
import App from './App.tsx'

applyRotatingBackground()
installButtonRipple()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CartProvider>
      <App />
    </CartProvider>
  </StrictMode>,
)
