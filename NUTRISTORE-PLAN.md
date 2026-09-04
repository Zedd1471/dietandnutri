# NutriStore — Online Healthy Snacks & Dried Fruits Store

## Overview
Add a full e-commerce storefront called **NutriStore** to the Diet & NutriPlus website. Customers can browse healthy snacks and dried fruits, add items to a cart, and checkout via Paystack/OPay. Admins can manage products (upload images, set prices, apply percentage-based sales) through the admin panel.

---

## Architecture Decisions

| Decision | Choice |
|---|---|
| Product fields | Name, price, sale %, image (minimal) |
| Store layout | Single page grid with category filters |
| Checkout flow | Cart → Paystack/OPay (same pattern as diet plans) |
| Image storage | Base64 in MongoDB (simple, small catalog) |
| Store icon | Storefront SVG icon |
| State management | React Context for cart (new) |

---

## Plan

### Phase 1: Backend — Models & Routes

#### 1a. Product Model (`server/src/models/Product.ts`)
```
Fields:
  - productId: string (auto-generated, unique)
  - name: string (required)
  - price: number (required, in NGN)
  - salePercent: number (0-100, default 0)
  - image: string (base64 data URI, required)
  - category: enum ['Dried Fruits', 'Healthy Snacks', 'Trail Mixes', 'Seeds & Nuts']
  - active: boolean (default true)
  - createdAt: Date
```

#### 1b. Order Model (`server/src/models/Order.ts`)
```
Fields:
  - orderId: string (auto-generated, unique)
  - items: [{ productId, name, quantity, unitPrice, salePrice }]
  - total: number
  - customerEmail: string
  - customerName: string
  - customerPhone: string
  - paymentReference: string
  - status: enum ['pending', 'paid', 'failed', 'fulfilled']
  - channel: string ('paystack' | 'opay')
  - createdAt: Date
```

#### 1c. Store Routes (`server/src/routes/store.ts`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/store/products` | No | List all active products |
| POST | `/api/admin/products` | Yes | Create product (with image upload) |
| PUT | `/api/admin/products/:id` | Yes | Update product |
| DELETE | `/api/admin/products/:id` | Yes | Soft-delete product (set active=false) |
| POST | `/api/store/orders/initialize` | No | Initialize payment for cart |
| POST | `/api/store/orders/verify` | No | Verify payment, mark order paid |

#### 1d. Register routes in `server/src/app.ts`
- Import and mount `storeRouter` at `/api/store` and `/api/admin/products`

---

### Phase 2: Frontend — Cart Context

#### 2a. Cart Context (`src/lib/CartContext.tsx`)
- `CartProvider` wraps the app
- State: `items[]` (productId, name, price, salePercent, image, quantity)
- Actions: `addItem`, `removeItem`, `updateQuantity`, `clearCart`, `getTotal`, `getItemCount`
- Persist cart to `localStorage` (`dietplus.cart`)
- Export `useCart` hook

#### 2b. Register provider in `src/main.tsx`
- Wrap `<App />` with `<CartProvider>`

---

### Phase 3: Frontend — NutriStore Page

#### 3a. Store Page (`src/pages/Store.tsx`)
- Header: "NutriStore" title + subtitle
- Category filter chips: All | Dried Fruits | Healthy Snacks | Trail Mixes | Seeds & Nuts
- Product grid (responsive: 1 col mobile, 2 col tablet, 3-4 col desktop)
- Each product card:
  - Product image (with sale badge overlay if salePercent > 0)
  - Product name
  - Price display: strikethrough original + discounted price (if on sale)
  - "Add to Cart" button
- Empty state when no products
- Loading skeleton state

#### 3b. Cart Sidebar/Drawer (`src/components/CartDrawer.tsx`)
- Slides in from right when cart icon clicked
- Lists cart items with image, name, quantity controls (+/-), remove button
- Subtotal display
- "Proceed to Checkout" button
- Empty cart state

#### 3c. Checkout Modal (`src/components/StoreCheckout.tsx`)
- Reuse pattern from Pricing.tsx PaystackModal
- Customer details form: Name, Email, Phone
- Order summary (items + total)
- Paystack / OPay payment buttons
- On success: redirect to `/store/order/success?reference=xxx`

#### 3d. Order Success Page (`src/pages/OrderSuccess.tsx`)
- Similar to PaymentCallback.tsx
- Verify payment on mount
- Show order confirmation with items and total
- "Continue Shopping" button

---

### Phase 4: Frontend — Navigation & Floating Button

#### 4a. Navbar Link (`src/components/layout.tsx`)
- Add "NutriStore" link between "Pricing" and "Contact"
- Storefront SVG icon (inline) next to text
- Cart item count badge on the link (if items in cart)

#### 4b. Floating Store Button (`src/components/layout.tsx`)
- Add floating button next to ThemeToggle (left of it)
- Same glassmorphism style as ThemeToggle
- Storefront SVG icon
- Opens CartDrawer on click
- Cart count badge (red circle with number)

#### 4c. Cart Icon in Navbar (`src/components/layout.tsx`)
- Small cart icon in topbar (desktop only) with item count badge
- Click opens CartDrawer

---

### Phase 5: Admin — Product Management

#### 5a. Admin Products Page (`src/pages/admin/Products.tsx`)
- Table listing all products (image thumbnail, name, price, sale %, category, status)
- "Add Product" button → opens modal/form
- Edit button per row → opens modal/form pre-filled
- Delete button per row (soft delete with confirmation)
- Image upload with preview

#### 5b. Product Form Component (`src/components/admin/ProductForm.tsx`)
- Fields: Name, Price (NGN), Sale % (0-100), Category (dropdown), Image upload
- Image preview on select
- Client-side validation (Zod)
- Base64 conversion on file upload
- Submit → POST /api/admin/products (create) or PUT /api/admin/products/:id (update)

#### 5c. Admin Sidebar Link (`src/components/layout.tsx`)
- Add "NutriStore" link in AdminLayout sidebar with storefront icon

#### 5d. Register route in `src/App.tsx`
- `/admin/store` → Products (lazy-loaded, AdminLayout, ProtectedRoute)

---

### Phase 6: CSS Styling

#### 6a. Store Page Styles (`src/index.css`)
- `.store-header` — page title section
- `.category-chips` — horizontal scrollable filter chips
- `.chip` / `.chip.active` — filter chip styles (glassmorphism)
- `.product-grid` — responsive CSS grid
- `.product-card` — glassmorphism card (matches existing card style)
- `.product-image` — square aspect ratio, object-fit cover
- `.sale-badge` — red/orange overlay badge (top-right corner)
- `.price-original` — strikethrough muted text
- `.price-sale` — bold green/brand color
- `.btn-add-cart` — add to cart button

#### 6b. Cart Drawer Styles
- `.cart-drawer` — fixed right panel, slides in with transform
- `.cart-overlay` — semi-transparent backdrop
- `.cart-item` — flex row with image, details, quantity controls
- `.cart-summary` — subtotal + checkout button

#### 6c. Checkout Modal Styles
- `.store-checkout-modal` — centered modal (matches PaystackModal)
- Order summary section
- Payment method buttons

#### 6d. Floating Store Button
- `.store-toggle-floating` — positioned left of `.theme-toggle-floating`
- Same glassmorphism circle style
- Cart count badge (`.cart-badge`) — small red circle with white text

#### 6e. Admin Products Styles
- `.admin-products` — table + form layout
- `.product-thumb` — small image thumbnail in table
- `.image-upload` — drag/select area with preview

#### 6f. Dark Mode Overrides
- All new components get `[data-theme='dark']` variants
- Product cards, cart drawer, checkout modal, admin table

---

### Phase 7: Routes & App Registration

#### 7a. `src/App.tsx`
- Add lazy imports: `Store`, `OrderSuccess`
- Add routes:
  - `/store` → Store (PublicLayout)
  - `/store/order/success` → OrderSuccess (PublicLayout)

#### 7b. `vercel.json`
- No changes needed (SPA rewrites already handle all routes)

---

## File List

### New Files (Frontend)
| File | Purpose |
|---|---|
| `src/lib/CartContext.tsx` | Cart state management (React Context) |
| `src/pages/Store.tsx` | NutriStore storefront page |
| `src/components/CartDrawer.tsx` | Slide-in cart panel |
| `src/components/StoreCheckout.tsx` | Checkout modal with Paystack/OPay |
| `src/pages/OrderSuccess.tsx` | Post-payment order confirmation |
| `src/pages/admin/Products.tsx` | Admin product management page |
| `src/components/admin/ProductForm.tsx` | Product create/edit form |

### New Files (Backend)
| File | Purpose |
|---|---|
| `server/src/models/Product.ts` | Product Mongoose model |
| `server/src/models/Order.ts` | Order Mongoose model |
| `server/src/routes/store.ts` | Store + admin product routes |

### Modified Files
| File | Changes |
|---|---|
| `src/main.tsx` | Wrap app with CartProvider |
| `src/App.tsx` | Add Store + OrderSuccess routes |
| `src/components/layout.tsx` | Navbar link, floating store button, cart icon, admin sidebar link |
| `src/index.css` | All NutriStore styles (store, cart, checkout, admin products, dark mode) |
| `server/src/app.ts` | Mount store routes |
| `server/src/config/env.ts` | No changes needed (no new env vars) |

---

## Dependencies

### Frontend
- No new packages needed (React Context is built-in, reuses existing payment pattern)

### Backend
- No new packages needed (Mongoose models + Express routes, reuses Paystack service)

---

## API Payloads

### POST /api/admin/products
```json
{
  "name": "Organic Dates",
  "price": 3500,
  "salePercent": 10,
  "category": "Dried Fruits",
  "image": "data:image/jpeg;base64,..."
}
```

### POST /api/store/orders/initialize
```json
{
  "email": "customer@example.com",
  "name": "Jane Doe",
  "phone": "+2348012345678",
  "items": [
    { "productId": "PROD-xxx", "quantity": 2 },
    { "productId": "PROD-yyy", "quantity": 1 }
  ],
  "paymentMethod": "paystack"
}
```

### POST /api/store/orders/verify
```json
{
  "reference": "PSK-XXXXXX"
}
```

---

## Verification

1. **Build**: Run `npm.cmd run build` — should compile with no errors
2. **Linter**: Run `npm.cmd run lint` if available
3. **Manual test**: Navigate to `/store`, verify products load (from API or empty state)
4. **Add to cart**: Click "Add to Cart", verify cart badge updates, cart drawer shows item
5. **Checkout**: Proceed to checkout, verify modal opens with order summary
6. **Admin**: Login to `/admin`, navigate to NutriStore, upload a product with image
7. **Dark mode**: Verify all new components respect dark/light theme
8. **Mobile**: Verify responsive layout on small viewports
