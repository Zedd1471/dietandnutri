import { useEffect, useState } from 'react'
import { useCart } from '../lib/CartContext'
import { Reveal, Stagger, StaggerItem } from '../components/motion'
import shoppingBagGif from '../assets/shopping-bag.gif'

const FALLBACK_CATEGORIES = ['Dried Fruits', 'Healthy Snacks', 'Trail Mixes', 'Seeds & Nuts']

interface Product {
  productId: string
  name: string
  price: number
  salePercent: number
  image: string
  category: string
}

function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)
  const salePrice = Math.round(product.price * (1 - product.salePercent / 100))
  const onSale = product.salePercent > 0

  function handleAdd() {
    addItem({
      productId: product.productId,
      name: product.name,
      price: product.price,
      salePercent: product.salePercent,
      image: product.image,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <div className="product-card">
      <div className="product-image-wrap">
        <img src={product.image} alt={product.name} className="product-image" />
        {onSale && <span className="sale-badge">{product.salePercent}% OFF</span>}
      </div>
      <div className="product-info">
        <span className="product-category">{product.category}</span>
        <h3 className="product-name">{product.name}</h3>
        <div className="product-pricing">
          {onSale && <span className="price-original">₦{product.price.toLocaleString()}</span>}
          <span className="price-current">₦{salePrice.toLocaleString()}</span>
        </div>
        <button type="button" className="btn btn-primary btn-block btn-add-cart" onClick={handleAdd}>
          {added ? 'Added!' : 'Add to Cart'}
        </button>
      </div>
    </div>
  )
}

export function Store() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<string[]>(FALLBACK_CATEGORIES)
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState<string>('All')

  useEffect(() => {
    window.scrollTo(0, 0)
    fetch('/api/store/products')
      .then((r) => r.json())
      .then((data) => setProducts(data.products ?? []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
    fetch('/api/store/categories')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories)
        }
      })
      .catch(() => {})
  }, [])

  const chips = ['All', ...categories.filter((c) => c !== 'All')]
  const filtered = activeCategory === 'All'
    ? products
    : products.filter((p) => p.category === activeCategory)

  return (
    <main className="container page">
      <Reveal>
        <div className="section-title section-title-center store-title">
          <h2 className="store-heading">
            <img src={shoppingBagGif} alt="" aria-hidden="true" className="store-heading-gif" />
            <span className="gradient-text-dark">NutriStore</span>
          </h2>
        </div>
      </Reveal>

      <Reveal>
        <div className="category-chips">
          {chips.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </Reveal>

      {loading ? (
        <div className="product-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="product-card skeleton">
              <div className="product-image-wrap skeleton-image" />
              <div className="product-info">
                <div className="skeleton-line skeleton-line-short" />
                <div className="skeleton-line" />
                <div className="skeleton-line skeleton-line-medium" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Reveal>
          <div className="empty-state">
            <p className="muted">
              {activeCategory === 'All'
                ? 'No products available yet. Check back soon!'
                : `No products in "${activeCategory}" yet.`}
            </p>
          </div>
        </Reveal>
      ) : (
        <Stagger className="product-grid">
          {filtered.map((product) => (
            <StaggerItem key={product.productId}>
              <ProductCard product={product} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </main>
  )
}
