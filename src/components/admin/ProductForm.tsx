import { useState, useRef } from 'react'
import { clearDraft, useDraft } from '../../lib/draft'

interface ProductFormData {
  name: string
  price: number
  salePercent: number
  discountLabel?: string
  category: string
  image: string
}

interface ProductFormProps {
  initial?: ProductFormData & { productId: string }
  categories: string[]
  onSubmit: (data: ProductFormData) => Promise<void>
  onCancel: () => void
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function ProductForm({ initial, categories, onSubmit, onCancel }: ProductFormProps) {
  const draftKey = initial ? `product-form.edit.${initial.productId}` : 'product-form.create'
  const [name, setName] = useDraft(`${draftKey}.name`, initial?.name ?? '')
  const [price, setPrice] = useDraft(`${draftKey}.price`, initial?.price ?? 0)
  const [salePercent, setSalePercent] = useDraft(`${draftKey}.salePercent`, initial?.salePercent ?? 0)
  const [discountLabel, setDiscountLabel] = useDraft(`${draftKey}.discountLabel`, initial?.discountLabel ?? '')
  const [category, setCategory] = useDraft<string>(
    `${draftKey}.category`,
    initial?.category ?? categories[0] ?? '',
  )
  const [image, setImage] = useDraft(`${draftKey}.image`, initial?.image ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function clearProductDraft() {
    for (const field of ['name', 'price', 'salePercent', 'discountLabel', 'category', 'image']) {
      clearDraft(`${draftKey}.${field}`)
    }
  }

  function handleCancel() {
    clearProductDraft()
    onCancel()
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 500 * 1024) {
      setError('Image must be under 500KB.')
      return
    }
    try {
      const base64 = await fileToBase64(file)
      setImage(base64)
      setError('')
    } catch {
      setError('Failed to read image file.')
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('Name is required.'); return }
    if (price <= 0) { setError('Price must be greater than 0.'); return }
    const pct = Math.min(99, Math.max(0, Math.round(salePercent || 0)))
    if (!category) { setError('Please select a category.'); return }
    if (!image) { setError('Please upload a product image.'); return }
    setError('')
    setSubmitting(true)
    try {
      await onSubmit({
        name: name.trim(),
        price,
        salePercent: pct,
        discountLabel: pct > 0 ? discountLabel.trim() : '',
        category,
        image,
      })
      clearProductDraft()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
      <div className="modal-overlay" role="dialog" aria-modal="true" onClick={handleCancel}>
      <div className="card modal-card product-form-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{initial ? 'Edit Product' : 'Add Product'}</h3>
        <form onSubmit={handleSubmit} className="product-form">
          <div className="field">
            <label className="label">Product Name</label>
            <input
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Organic Dates"
            />
          </div>
          <div className="form-row">
            <div className="field">
              <label className="label">Price (₦)</label>
              <input
                type="number"
                className="input"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                min={0}
              />
            </div>
            <div className="field">
              <label className="label">Discount (%)</label>
              <input
                type="number"
                className="input"
                value={salePercent}
                onChange={(e) => setSalePercent(Math.min(99, Math.max(0, Number(e.target.value))))}
                min={0}
                max={99}
              />
            </div>
          </div>
          <div className="field">
            <label className="label">Promo badge label (optional)</label>
            <input
              type="text"
              className="input"
              maxLength={40}
              value={discountLabel}
              onChange={(e) => setDiscountLabel(e.target.value)}
              placeholder={salePercent > 0 ? `${salePercent}% OFF` : 'e.g. Launch Offer'}
            />
          </div>
          {price > 0 && (
            <div className="pricing-admin-preview" style={{ marginBottom: 12 }}>
              <span className="muted small">Checkout price</span>
              <div>
                {salePercent > 0 && (
                  <span className="plan-price-original" style={{ marginRight: 8 }}>
                    ₦{price.toLocaleString()}
                  </span>
                )}
                <strong>₦{Math.round(price * (1 - Math.min(99, Math.max(0, salePercent)) / 100)).toLocaleString()}</strong>
              </div>
              {salePercent > 0 && (
                <span className="small" style={{ color: 'var(--color-primary)' }}>
                  Customer saves ₦{(price - Math.round(price * (1 - Math.min(99, Math.max(0, salePercent)) / 100))).toLocaleString()}
                </span>
              )}
            </div>
          )}
          <div className="field">
            <label className="label">Category</label>
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label">Product Image</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileRef.current?.click()}
            >
              {image ? 'Change Image' : 'Select Image'}
            </button>
            {image && (
              <div className="image-preview">
                <img src={image} alt="Preview" />
              </div>
            )}
          </div>
          {error && <div className="alert alert-danger">{error}</div>}
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : initial ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
