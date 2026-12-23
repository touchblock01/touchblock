import { useState } from 'react';
import { Minus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Category, Product } from '../../types';
import { calculateDiscountPercent, formatINR } from '../../utils/commerce';
import { ResilientImage } from '../ResilientImage';
import { ImageUploadField } from '../ImageUploadField';

interface ProductsTabProps {
  products: Product[];
  categories: Category[];
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onAdjustStock: (productId: string, delta: number) => void;
}

interface ProductFormState {
  id?: string;
  title: string;
  categoryId: string;
  price: string;
  mrp: string;
  imageUrl: string;
  description: string;
  fabricCare: string;
  variantsText: string;
  stock: string;
}

export function ProductsTab({
  products,
  categories,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
}: ProductsTabProps) {
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [formError, setFormError] = useState('');

  const catLookup = new Map(categories.map((c) => [c.id, c.name]));

  const filtered = products.filter((p) => {
    if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= 5)) return false;
    if (stockFilter === 'out' && p.stock !== 0) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      (catLookup.get(p.categoryId) || '').toLowerCase().includes(q)
    );
  });

  const openNew = () => {
    setFormError('');
    setEditing({
      title: '',
      categoryId: categories[0]?.id || '',
      price: '1999',
      mrp: '2699',
      imageUrl: '',
      description: '',
      fabricCare: '100% pure cotton. Gentle cold wash separately. Dry in shade.',
      variantsText: 'Single, Queen, King',
      stock: '10',
    });
  };

  const openEdit = (p: Product) => {
    setFormError('');
    setEditing({
      id: p.id,
      title: p.title,
      categoryId: p.categoryId,
      price: String(p.price),
      mrp: String(p.mrp),
      imageUrl: p.imageUrl,
      description: p.description,
      fabricCare: p.fabricCare,
      variantsText: p.variants.join(', '),
      stock: String(p.stock),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const price = Number(editing.price);
    const mrp = Number(editing.mrp);
    const stock = Number(editing.stock);
    if (!editing.title.trim()) {
      setFormError('Product title is required.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Selling price must be greater than 0.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setFormError('Stock quantity must be 0 or greater.');
      return;
    }

    const variants = editing.variantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = editing.id ? products.find((p) => p.id === editing.id) : undefined;

    onSaveProduct({
      id: editing.id || `prod-${Date.now()}`,
      title: editing.title.trim(),
      categoryId: editing.categoryId || categories[0]?.id || '',
      price: Math.round(price),
      mrp: Number.isFinite(mrp) && mrp >= price ? Math.round(mrp) : Math.round(price),
      imageUrl: editing.imageUrl.trim(),
      imagePosition: existing?.imagePosition,
      imageFilter: existing?.imageFilter,
      imageScale: existing?.imageScale,
      description: editing.description.trim() || 'Hand-block printed artisanal cotton textile from Jaipur.',
      fabricCare: editing.fabricCare.trim() || 'Gentle cold wash separately.',
      variants: variants.length > 0 ? variants : ['Standard'],
      stock: Math.floor(stock),
      featured: existing?.featured ?? true,
      createdAt: existing?.createdAt || new Date().toISOString(),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B665F]" />
            <label htmlFor="admin-product-search" className="sr-only">
              Search products
            </label>
            <input
              id="admin-product-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or category..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="inline-flex bg-white border border-[#DCD6CC] rounded-sm p-0.5">
            {([
              ['all', 'All'],
              ['low', 'Low Stock (≤5)'],
              ['out', 'Out of Stock'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStockFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xs cursor-pointer transition-colors ${
                  stockFilter === key
                    ? 'bg-[#1B365D] text-white'
                    : 'text-[#5C5750] hover:bg-[#F2EFEA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Product Table */}
      <div className="bg-white border border-[#E4E0D8] rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-[#E4E0D8] bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#6B665F]">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Price / MRP</th>
              <th className="py-3 px-4">Stock Control</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE7DF] text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#6B665F]">
                  No products found for this filter.
                </td>
              </tr>
            ) : (
              filtered.map((product) => {
                const discount = calculateDiscountPercent(product.price, product.mrp);
                return (
                  <tr key={product.id} className="hover:bg-[#FCFBF9]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xs overflow-hidden shrink-0 bg-[#F2EDE6]">
                          <ResilientImage
                            src={product.imageUrl}
                            alt={product.title}
                            objectPosition={product.imagePosition}
                            imageFilter={product.imageFilter}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-[#1F1F1F] truncate max-w-[260px]">
                            {product.title}
                          </div>
                          <div className="text-[11px] text-[#6B665F] truncate max-w-[260px]">
                            {product.variants.join(' · ')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4A4640]">
                      {catLookup.get(product.categoryId) || 'Uncategorized'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-semibold text-[#1F1F1F]">
                        {formatINR(product.price)}
                      </div>
                      {discount > 0 && (
                        <div className="text-[11px] text-[#6B665F]">
                          <span className="line-through mr-1">{formatINR(product.mrp)}</span>
                          <span className="text-[#2E6A4F]">{discount}% off</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center border border-[#DCD6CC] rounded-xs bg-white">
                          <button
                            type="button"
                            onClick={() => onAdjustStock(product.id, -1)}
                            disabled={product.stock <= 0}
                            className="p-1.5 hover:bg-black/5 disabled:opacity-35 cursor-pointer"
                            aria-label={`Decrease stock for ${product.title}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {product.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(product.id, 1)}
                            className="p-1.5 hover:bg-black/5 cursor-pointer"
                            aria-label={`Increase stock for ${product.title}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        {product.stock === 0 ? (
                          <span className="text-[11px] font-medium text-[#A62B2B]">
                            Out
                          </span>
                        ) : product.stock <= 5 ? (
                          <span className="text-[11px] font-medium text-[#A34A1F]">
                            Low
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          className="p-2 rounded-sm hover:bg-[#F2EFEA] text-[#3F3B36] cursor-pointer"
                          aria-label={`Edit ${product.title}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(product.id)}
                          className="p-2 rounded-sm hover:bg-[#FCEEEE] text-[#A62B2B] cursor-pointer"
                          aria-label={`Delete ${product.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={editing.id ? 'Edit product' : 'Add new product'}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E4E0D8] flex items-center justify-between sticky top-0 bg-white">
              <h2 className="font-serif-display text-xl font-medium">
                {editing.id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded hover:bg-black/5 cursor-pointer"
                aria-label="Close product form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 text-xs rounded-sm bg-[#FCEEEE] text-[#A62B2B] border border-[#ECC7C7]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="pf-title" className="block text-xs font-medium mb-1">
                    Product Title *
                  </label>
                  <input
                    id="pf-title"
                    type="text"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="e.g. Ajrakh Indigo Cotton Bedsheet"
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
                  />
                </div>

                <div>
                  <label htmlFor="pf-category" className="block text-xs font-medium mb-1">
                    Category
                  </label>
                  <select
                    id="pf-category"
                    value={editing.categoryId}
                    onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm bg-white focus:outline-none focus:border-[#1B365D]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pf-stock" className="block text-xs font-medium mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    id="pf-stock"
                    type="number"
                    min="0"
                    value={editing.stock}
                    onChange={(e) => setEditing({ ...editing, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm tabular-nums focus:outline-none focus:border-[#1B365D]"
                  />
                </div>

                <div>
                  <label htmlFor="pf-price" className="block text-xs font-medium mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    id="pf-price"
                    type="number"
                    min="1"
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm tabular-nums focus:outline-none focus:border-[#1B365D]"
                  />
                </div>

                <div>
                  <label htmlFor="pf-mrp" className="block text-xs font-medium mb-1">
                    MRP (₹)
                  </label>
                  <input
                    id="pf-mrp"
                    type="number"
                    min="1"
                    value={editing.mrp}
                    onChange={(e) => setEditing({ ...editing, mrp: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm tabular-nums focus:outline-none focus:border-[#1B365D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pf-variants" className="block text-xs font-medium mb-1">
                    Variants / Sizes (comma-separated)
                  </label>
                  <input
                    id="pf-variants"
                    type="text"
                    value={editing.variantsText}
                    onChange={(e) => setEditing({ ...editing, variantsText: e.target.value })}
                    placeholder="Single, Queen, King"
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <ImageUploadField
                    label="Product Image"
                    value={editing.imageUrl}
                    onChange={(nextUrl) => setEditing({ ...editing, imageUrl: nextUrl })}
                    folder="products"
                    placeholder="https://... or upload from device"
                    helpText="Upload JPG, PNG, WebP, or GIF (max 5 MB), or paste a direct image URL."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pf-desc" className="block text-xs font-medium mb-1">
                    Description
                  </label>
                  <textarea
                    id="pf-desc"
                    rows={3}
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pf-care" className="block text-xs font-medium mb-1">
                    Fabric &amp; Care
                  </label>
                  <input
                    id="pf-care"
                    type="text"
                    value={editing.fabricCare}
                    onChange={(e) => setEditing({ ...editing, fabricCare: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E0D8] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium rounded-sm border border-[#DCD6CC] hover:bg-[#F2EFEA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium rounded-sm bg-[#1B365D] text-white hover:bg-[#132744] cursor-pointer"
                >
                  {editing.id ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
