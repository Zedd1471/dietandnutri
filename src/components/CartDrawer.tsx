import { useCart } from '../lib/CartContext'
import { Sparkles } from './Sparkles'

interface CartDrawerProps {
  open: boolean
  onClose: () => void
  onCheckout: () => void
}

export function CartDrawer({ open, onClose, onCheckout }: CartDrawerProps) {
  const { items, removeItem, updateQuantity, getTotal, getItemCount } = useCart()

  if (!open) return null

  return (
    <>
      <div className="cart-overlay" onClick={onClose} />
      <div className="cart-drawer">
        <div className="cart-drawer-header">
          <h3>Your Cart ({getItemCount()})</h3>
          <button type="button" className="cart-close" onClick={onClose} aria-label="Close cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <p className="muted">Your cart is empty.</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => {
                const salePrice = Math.round(item.price * (1 - item.salePercent / 100))
                return (
                  <div key={item.productId} className="cart-item">
                    <img src={item.image} alt={item.name} className="cart-item-image" />
                    <div className="cart-item-details">
                      <span className="cart-item-name">{item.name}</span>
                      <span className="cart-item-price">₦{salePrice.toLocaleString()}</span>
                      <div className="cart-item-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          −
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="cart-item-remove"
                          onClick={() => removeItem(item.productId)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="cart-drawer-footer">
              <div className="cart-total">
                <span>Total</span>
                <span className="cart-total-amount">₦{getTotal().toLocaleString()}</span>
              </div>
              <button type="button" className="btn btn-primary btn-block" onClick={onCheckout}>
                <Sparkles />
                <span className="btn-label">Proceed to Checkout</span>
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
