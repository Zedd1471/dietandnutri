import { useEffect, useState } from 'react'
import { useDraft } from '../../lib/draft'
import { api, ApiError } from '../../lib/api'
import { ProductForm } from '../../components/admin/ProductForm'
import { Reveal } from '../../components/motion'

interface Product {
  productId: string
  name: string
  price: number
  salePercent: number
  discountLabel?: string
  image: string
  category: string
  active: boolean
}

interface Category {
  categoryId: string
  name: string
}

export function Products() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<(Product) | null>(null)
  const [newCategory, setNewCategory] = useDraft('products.new-category', '')
  const [categoryError, setCategoryError] = useState('')
  const [addingCategory, setAddingCategory] = useState(false)
  const [promoCategory, setPromoCategory] = useState('All')
  const [promoPercent, setPromoPercent] = useState('0')
  const [promoLabel, setPromoLabel] = useState('')
  const [promoBusy, setPromoBusy] = useState(false)
  const [promoStatus, setPromoStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  async function loadProducts() {
    setLoading(true)
    try {
      const data = await api<{ products: Product[] }>('/store/products')
      setProducts(data.products ?? [])
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

  async function loadCategories() {
    try {
      const data = await api<{ categories: Category[] }>('/admin/categories')
      setCategories(data.categories ?? [])
    } catch {
      setCategories([])
    }
  }

  useEffect(() => {
    loadProducts()
    loadCategories()
  }, [])

  async function handleCreate(data: { name: string; price: number; salePercent: number; discountLabel?: string; category: string; image: string }) {
    await api('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    setFormOpen(false)
    loadProducts()
  }

  async function handleUpdate(data: { name: string; price: number; salePercent: number; discountLabel?: string; category: string; image: string }) {
    if (!editing) return
    await api(`/admin/products/${editing.productId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
    setEditing(null)
    loadProducts()
  }

  async function handleClearProductDiscount(productId: string) {
    try {
      await api(`/admin/products/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ salePercent: 0, discountLabel: '' }),
      })
      loadProducts()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not clear discount.')
    }
  }

  async function handleBulkPromo(overridePercent?: number) {
    const pct = overridePercent ?? Math.round(Number(promoPercent || '0'))
    if (!Number.isFinite(pct) || pct < 0 || pct > 99) {
      setPromoStatus({ type: 'err', text: 'Discount must be between 0% and 99%.' })
      return
    }
    setPromoBusy(true)
    setPromoStatus(null)
    try {
      const label = pct > 0 ? promoLabel.trim() : ''
      const res = await api<{ matched: number }>('/admin/products/promo', {
        method: 'PUT',
        body: JSON.stringify({
          category: promoCategory,
          salePercent: pct,
          discountLabel: label,
        }),
      })
      if (pct === 0) {
        setPromoPercent('0')
        setPromoLabel('')
      }
      setPromoStatus({
        type: 'ok',
        text: pct > 0
          ? `Applied ${pct}% promo to ${res.matched} product${res.matched === 1 ? '' : 's'}.`
          : `Cleared discounts on ${res.matched} product${res.matched === 1 ? '' : 's'}.`,
      })
      await loadProducts()
    } catch (err) {
      setPromoStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not apply promo.',
      })
    } finally {
      setPromoBusy(false)
    }
  }

  async function handleDelete(productId: string) {
    if (!confirm('Remove this product?')) return
    try {
      await api(`/admin/products/${productId}`, { method: 'DELETE' })
      loadProducts()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not remove the product.')
    }
  }

  async function handleAddCategory() {
    const name = newCategory.trim()
    if (!name) return
    setCategoryError('')
    setAddingCategory(true)
    try {
      await api('/admin/categories', { method: 'POST', body: JSON.stringify({ name }) })
      setNewCategory('')
      await loadCategories()
    } catch (err) {
      setCategoryError(err instanceof ApiError ? err.message : 'Could not add category.')
    } finally {
      setAddingCategory(false)
    }
  }

  async function handleDeleteCategory(categoryId: string, name: string) {
    if (!confirm(`Remove the "${name}" category?`)) return
    setCategoryError('')
    try {
      await api(`/admin/categories/${categoryId}`, { method: 'DELETE' })
      await loadCategories()
    } catch (err) {
      setCategoryError(err instanceof ApiError ? err.message : 'Could not remove category.')
    }
  }

  const categoryNames = categories.map((c) => c.name)

  return (
    <div className="admin-store">
      <Reveal>
        <div className="admin-header">
          <h2>NutriStore</h2>
          <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
            + Add Product
          </button>
        </div>
      </Reveal>

      {loading ? (
        <div className="page-loader" role="status" aria-label="Loading products">
          <span className="page-loader-spin" />
        </div>
      ) : products.length === 0 ? (
        <Reveal>
          <div className="empty-state">
            <p className="muted">No products yet. Add your first product to get started.</p>
          </div>
        </Reveal>
      ) : (
        <Reveal>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Sale</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const salePrice = Math.round(product.price * (1 - product.salePercent / 100))
                  return (
                    <tr key={product.productId}>
                      <td>
                        <img src={product.image} alt={product.name} className="product-thumb" />
                      </td>
                      <td>{product.name}</td>
                      <td><span className="badge">{product.category}</span></td>
                      <td>
                        {product.salePercent > 0 && (
                          <span className="price-original" style={{ marginRight: 6 }}>
                            ₦{product.price.toLocaleString()}
                          </span>
                        )}
                        ₦{salePrice.toLocaleString()}
                      </td>
                      <td>
                        {product.salePercent > 0 ? (
                          <span className="plan-discount-badge">
                            {product.discountLabel?.trim()
                              ? `${product.discountLabel.trim()} (${product.salePercent}%)`
                              : `${product.salePercent}% OFF`}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditing(product)}
                          >
                            Edit
                          </button>
                          {product.salePercent > 0 && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleClearProductDiscount(product.productId)}
                            >
                              Clear sale
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDelete(product.productId)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Reveal>
      )}

      <Reveal>
        <div className="card category-manager" style={{ marginBottom: 20 }}>
          <h3>Store Promo Discount</h3>
          <p className="muted small" style={{ marginTop: 4, marginBottom: 14 }}>
            Apply a percentage discount and optional promo badge across all NutriStore items or a single category.
          </p>
          <div className="pricing-admin-grid" style={{ alignItems: 'end' }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="label">Applies to</label>
              <select
                className="input"
                value={promoCategory}
                onChange={(e) => setPromoCategory(e.target.value)}
              >
                <option value="All">All products</option>
                {categoryNames.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="label">Discount (%)</label>
              <input
                type="number"
                className="input"
                min={0}
                max={99}
                value={promoPercent}
                onChange={(e) => setPromoPercent(e.target.value)}
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="label">Promo badge label (optional)</label>
              <input
                type="text"
                className="input"
                maxLength={40}
                placeholder="e.g. Weekend Promo"
                value={promoLabel}
                onChange={(e) => setPromoLabel(e.target.value)}
              />
            </div>
          </div>
          <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={promoBusy || products.length === 0}
              onClick={() => handleBulkPromo()}
            >
              {promoBusy ? 'Applying…' : 'Apply Promo'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={promoBusy || products.length === 0}
              onClick={() => handleBulkPromo(0)}
            >
              Clear Promos
            </button>
          </div>
          {promoStatus && (
            <p
              className="small"
              style={{
                marginTop: 10,
                color: promoStatus.type === 'err' ? 'var(--color-danger, #dc2626)' : 'var(--color-primary)',
              }}
            >
              {promoStatus.text}
            </p>
          )}
        </div>
      </Reveal>

      <Reveal>
        <div className="card category-manager">
          <h3>Categories</h3>
          <div className="category-list">
            {categories.length === 0 && (
              <p className="muted small">No categories yet — add one below.</p>
            )}
            {categories.map((cat) => (
              <span key={cat.categoryId} className="badge badge-removable">
                {cat.name}
                <button
                  type="button"
                  className="badge-remove"
                  aria-label={`Remove ${cat.name}`}
                  onClick={() => handleDeleteCategory(cat.categoryId, cat.name)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="row category-add-row">
            <input
              type="text"
              className="input"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category name"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddCategory() }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={addingCategory || !newCategory.trim()}
              onClick={handleAddCategory}
            >
              {addingCategory ? 'Adding…' : 'Add'}
            </button>
          </div>
          {categoryError && <div className="alert alert-danger" style={{ marginTop: 12 }}>{categoryError}</div>}
        </div>
      </Reveal>

      {formOpen && (
        <ProductForm categories={categoryNames} onSubmit={handleCreate} onCancel={() => setFormOpen(false)} />
      )}
      {editing && (
        <ProductForm
          initial={editing}
          categories={categoryNames}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  )
}
