import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Category, NavItem } from '../../types';
import { ResilientImage } from '../ResilientImage';
import { ImageUploadField } from '../ImageUploadField';

interface NavigationCategoriesTabProps {
  navItems: NavItem[];
  categories: Category[];
  onSaveNavItems: (items: NavItem[]) => void;
  onSaveCategories: (items: Category[]) => void;
}

export function NavigationCategoriesTab({
  navItems,
  categories,
  onSaveNavItems,
  onSaveCategories,
}: NavigationCategoriesTabProps) {
  const [subTab, setSubTab] = useState<'header' | 'categories'>('header');

  // Header Nav form state
  const [navLabel, setNavLabel] = useState('');
  const [navTarget, setNavTarget] = useState('#collection');
  const [editingNavId, setEditingNavId] = useState<string | null>(null);

  // Category form state
  const [catName, setCatName] = useState('');
  const [catImage, setCatImage] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  const sortedNav = [...navItems].sort((a, b) => a.order - b.order);
  const sortedCats = [...categories].sort((a, b) => a.order - b.order);

  const submitNav = (e: React.FormEvent) => {
    e.preventDefault();
    if (!navLabel.trim()) return;
    if (editingNavId) {
      onSaveNavItems(
        sortedNav.map((item) =>
          item.id === editingNavId
            ? { ...item, label: navLabel.trim(), target: navTarget.trim() || '#collection' }
            : item
        )
      );
      setEditingNavId(null);
    } else {
      onSaveNavItems([
        ...sortedNav,
        {
          id: `nav-${Date.now()}`,
          label: navLabel.trim(),
          target: navTarget.trim() || '#collection',
          visible: true,
          order: sortedNav.length,
        },
      ]);
    }
    setNavLabel('');
    setNavTarget('#collection');
  };

  const moveNav = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= sortedNav.length) return;
    const copy = [...sortedNav];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    onSaveNavItems(copy.map((item, i) => ({ ...item, order: i })));
  };

  const submitCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = catName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (editingCatId) {
      onSaveCategories(
        sortedCats.map((c) =>
          c.id === editingCatId
            ? {
                ...c,
                name: catName.trim(),
                slug,
                imageUrl: catImage.trim(),
                description: catDesc.trim(),
              }
            : c
        )
      );
      setEditingCatId(null);
    } else {
      onSaveCategories([
        ...sortedCats,
        {
          id: `cat-${Date.now()}`,
          name: catName.trim(),
          slug,
          imageUrl: catImage.trim(),
          description: catDesc.trim() || 'Hand-block printed artisanal cotton collection.',
          visible: true,
          order: sortedCats.length,
        },
      ]);
    }
    setCatName('');
    setCatImage('');
    setCatDesc('');
  };

  const moveCategory = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= sortedCats.length) return;
    const copy = [...sortedCats];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    onSaveCategories(copy.map((item, i) => ({ ...item, order: i })));
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="inline-flex bg-white border border-[#DCD6CC] rounded-sm p-1">
        <button
          type="button"
          onClick={() => setSubTab('header')}
          className={`px-4 py-2 text-xs font-medium rounded-xs cursor-pointer transition-colors ${
            subTab === 'header' ? 'bg-[#1B365D] text-white' : 'text-[#4A4640]'
          }`}
        >
          Header Navigation ({sortedNav.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('categories')}
          className={`px-4 py-2 text-xs font-medium rounded-xs cursor-pointer transition-colors ${
            subTab === 'categories' ? 'bg-[#1B365D] text-white' : 'text-[#4A4640]'
          }`}
        >
          Product Categories ({sortedCats.length})
        </button>
      </div>

      {subTab === 'header' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={submitNav}
            className="lg:col-span-4 bg-white border border-[#E4E0D8] rounded-sm p-5 space-y-4 h-fit"
          >
            <h2 className="font-serif-display text-lg font-medium">
              {editingNavId ? 'Edit Nav Link' : 'Add Header Link'}
            </h2>
            <div>
              <label htmlFor="nav-label" className="block text-xs font-medium mb-1">
                Link Label *
              </label>
              <input
                id="nav-label"
                type="text"
                value={navLabel}
                onChange={(e) => setNavLabel(e.target.value)}
                placeholder="e.g. Wholesale"
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <div>
              <label htmlFor="nav-target" className="block text-xs font-medium mb-1">
                Destination / Filter
              </label>
              <select
                id="nav-target"
                value={navTarget}
                onChange={(e) => setNavTarget(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm bg-white focus:outline-none focus:border-[#1B365D]"
              >
                <option value="#top">Top / Home</option>
                <option value="#collection">All Products</option>
                <option value="#categories">Shop by Category</option>
                <option value="#craft">Our Craft Section</option>
                {sortedCats.map((c) => (
                  <option key={c.id} value={`cat:${c.id}`}>
                    Category: {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-sm bg-[#1B365D] text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingNavId ? 'Update' : 'Add Link'}</span>
              </button>
              {editingNavId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNavId(null);
                    setNavLabel('');
                    setNavTarget('#collection');
                  }}
                  className="px-3 py-2 text-xs border border-[#DCD6CC] rounded-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#E4E0D8] rounded-sm divide-y divide-[#ECE7DF]">
            {sortedNav.map((item, idx) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-medium text-sm ${
                        item.visible ? 'text-[#1F1F1F]' : 'text-[#9B958C] line-through'
                      }`}
                    >
                      {item.label}
                    </span>
                    {!item.visible && (
                      <span className="text-[11px] text-[#8F5A12]">Hidden</span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B665F] truncate">{item.target}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveNav(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded hover:bg-[#F2EFEA] disabled:opacity-30 cursor-pointer"
                    aria-label={`Move ${item.label} up`}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveNav(idx, 1)}
                    disabled={idx === sortedNav.length - 1}
                    className="p-1.5 rounded hover:bg-[#F2EFEA] disabled:opacity-30 cursor-pointer"
                    aria-label={`Move ${item.label} down`}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveNavItems(
                        sortedNav.map((n) =>
                          n.id === item.id ? { ...n, visible: !n.visible } : n
                        )
                      )
                    }
                    className="p-1.5 rounded hover:bg-[#F2EFEA] cursor-pointer"
                    aria-label={item.visible ? `Hide ${item.label}` : `Show ${item.label}`}
                  >
                    {item.visible ? (
                      <Eye className="w-4 h-4 text-[#1B365D]" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-[#9B958C]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNavId(item.id);
                      setNavLabel(item.label);
                      setNavTarget(item.target);
                    }}
                    className="p-1.5 rounded hover:bg-[#F2EFEA] cursor-pointer"
                    aria-label={`Edit ${item.label}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveNavItems(
                        sortedNav
                          .filter((n) => n.id !== item.id)
                          .map((n, i) => ({ ...n, order: i }))
                      )
                    }
                    className="p-1.5 rounded hover:bg-[#FCEEEE] text-[#A62B2B] cursor-pointer"
                    aria-label={`Delete ${item.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={submitCategory}
            className="lg:col-span-4 bg-white border border-[#E4E0D8] rounded-sm p-5 space-y-4 h-fit"
          >
            <h2 className="font-serif-display text-lg font-medium">
              {editingCatId ? 'Edit Category' : 'Add Category'}
            </h2>
            <div>
              <label htmlFor="cat-name" className="block text-xs font-medium mb-1">
                Category Name *
              </label>
              <input
                id="cat-name"
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Dining Napkins"
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <ImageUploadField
              label="Cover Image"
              value={catImage}
              onChange={setCatImage}
              folder="categories"
              placeholder="https://... or upload from device"
              helpText="JPG, PNG, WebP, or GIF (max 5 MB)."
            />
            <div>
              <label htmlFor="cat-desc" className="block text-xs font-medium mb-1">
                Short Description
              </label>
              <textarea
                id="cat-desc"
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCD6CC] rounded-sm focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-sm bg-[#1B365D] text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingCatId ? 'Update' : 'Add Category'}</span>
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatImage('');
                    setCatDesc('');
                  }}
                  className="px-3 py-2 text-xs border border-[#DCD6CC] rounded-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#E4E0D8] rounded-sm divide-y divide-[#ECE7DF]">
            {sortedCats.map((cat, idx) => (
              <div
                key={cat.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xs overflow-hidden shrink-0 bg-[#F2EDE6]">
                    <ResilientImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      fallbackTitle={cat.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-medium text-sm ${
                          cat.visible ? 'text-[#1F1F1F]' : 'text-[#9B958C] line-through'
                        }`}
                      >
                        {cat.name}
                      </span>
                      {!cat.visible && (
                        <span className="text-[11px] text-[#8F5A12]">Hidden</span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B665F] truncate max-w-xs">
                      {cat.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveCategory(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded hover:bg-[#F2EFEA] disabled:opacity-30 cursor-pointer"
                    aria-label={`Move ${cat.name} up`}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCategory(idx, 1)}
                    disabled={idx === sortedCats.length - 1}
                    className="p-1.5 rounded hover:bg-[#F2EFEA] disabled:opacity-30 cursor-pointer"
                    aria-label={`Move ${cat.name} down`}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveCategories(
                        sortedCats.map((c) =>
                          c.id === cat.id ? { ...c, visible: !c.visible } : c
                        )
                      )
                    }
                    className="p-1.5 rounded hover:bg-[#F2EFEA] cursor-pointer"
                    aria-label={cat.visible ? `Hide ${cat.name}` : `Show ${cat.name}`}
                  >
                    {cat.visible ? (
                      <Eye className="w-4 h-4 text-[#1B365D]" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-[#9B958C]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setCatName(cat.name);
                      setCatImage(cat.imageUrl);
                      setCatDesc(cat.description);
                    }}
                    className="p-1.5 rounded hover:bg-[#F2EFEA] cursor-pointer"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveCategories(
                        sortedCats
                          .filter((c) => c.id !== cat.id)
                          .map((c, i) => ({ ...c, order: i }))
                      )
                    }
                    className="p-1.5 rounded hover:bg-[#FCEEEE] text-[#A62B2B] cursor-pointer"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
