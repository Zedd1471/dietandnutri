import { useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { ProductForm } from '../../components/admin/ProductForm'
import { Reveal } from '../../components/motion'
import { Sparkles } from '../../components/Sparkles'

interface Product {
  productId: string
  name: string
  price: number
  salePercent: number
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
  const [newCategory, setNewCategory] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [addingCategory, setAddingCategory] = useState(false)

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

  async function handleCreate(data: { name: string; price: number; salePercent: number; category: string; image: string }) {
    await api('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    setFormOpen(false)
    loadProducts()
  }

  async function handleUpdate(data: { name: string; price: number; salePercent: number; category: string; image: string }) {
    if (!editing) return
    await api(`/admin/products/${editing.productId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
    setEditing(null)
    loadProducts()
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
            <Sparkles />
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
                      <td>{product.salePercent > 0 ? `${product.salePercent}%` : '—'}</td>
                      <td>
                        <div className="row" style={{ gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditing(product)}
                          >
                            Edit
                          </button>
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
