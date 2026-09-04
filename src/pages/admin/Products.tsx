import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { ProductForm } from '../../components/admin/ProductForm'
import { Reveal } from '../../components/motion'

interface Product {
  productId: string
  name: string
  price: number
  salePercent: number
  image: string
  category: string
  active: boolean
}

export function Products() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<(Product) | null>(null)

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

  useEffect(() => {
    loadProducts()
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
    await api(`/admin/products/${productId}`, { method: 'DELETE' })
    loadProducts()
  }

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

      {formOpen && (
        <ProductForm onSubmit={handleCreate} onCancel={() => setFormOpen(false)} />
      )}
      {editing && (
        <ProductForm
          initial={editing}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  )
}
