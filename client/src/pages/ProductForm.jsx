import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, CONDITIONS, TYPES, idOf } from '../utils';

const INITIAL = {
  title: '',
  description: '',
  category: CATEGORIES[0],
  type: 'sell',
  condition: 'good',
  price: '',
  imageUrl: '',
};

export default function ProductForm() {
  const { id } = useParams(); // present only when editing
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { user, userId, isAdmin } = useAuth();

  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  // When editing: load the existing product into the form
  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/products/${id}`);
        const p = data.product || data;
        if (cancelled) return;
        if (idOf(p.seller) !== userId && !isAdmin) {
          toast.error('You can only edit your own listings');
          navigate('/dashboard');
          return;
        }
        setForm({
          title: p.title,
          description: p.description,
          category: p.category,
          type: p.type,
          condition: p.condition,
          price: p.type === 'sell' ? String(p.price) : '',
          imageUrl: p.imageUrl || '',
        });
      } catch (err) {
        if (!cancelled) {
          toast.error(errMsg(err));
          navigate('/dashboard');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, userId, isAdmin, navigate, toast]);

  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' })); // clear that field's error as the user types
  };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Title must be at least 3 characters';
    if (form.description.trim().length < 10) e.description = 'Please describe the item in at least 10 characters';
    if (form.type === 'sell' && (form.price === '' || Number(form.price) < 0)) e.price = 'Enter a valid price';
    if (form.imageUrl && !/^https?:\/\/.+/i.test(form.imageUrl.trim())) {
      e.imageUrl = 'Image link must start with http:// or https://';
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      type: form.type,
      condition: form.condition,
      price: form.type === 'sell' ? Number(form.price) : 0, // free/exchange items cost 0
    };
    if (form.imageUrl.trim()) payload.imageUrl = form.imageUrl.trim();

    setSaving(true);
    try {
      const { data } = isEdit
        ? await api.put(`/products/${id}`, payload)
        : await api.post('/products', payload);
      toast.success(isEdit ? 'Listing updated' : 'Your item is now live!');
      const saved = data.product || data;
      navigate(saved?._id ? `/products/${saved._id}` : '/dashboard');
    } catch (err) {
      setServerError(errMsg(err));
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container page">
        <div className="skeleton skeleton-detail" />
      </div>
    );
  }

  // Data for the live preview card on the right
  const preview = {
    ...form,
    _id: 'preview',
    title: form.title || 'Your item title',
    price: Number(form.price) || 0,
    seller: { name: user.name, college: user.college },
    status: 'available',
    createdAt: new Date().toISOString(),
  };

  return (
    <div className="container page">
      <Link to="/dashboard" className="back-link">← Back to dashboard</Link>
      <h1 className="page-title">{isEdit ? 'Edit listing' : 'Sell an item'}</h1>
      <p className="muted page-sub">
        {isEdit ? 'Update the details below.' : 'Fill in the details. Your listing appears on the home page instantly.'}
      </p>

      <div className="form-layout">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          {serverError && <div className="alert alert-error">{serverError}</div>}

          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              maxLength={80}
              placeholder="e.g. Engineering Maths Book"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
            />
            <div className="field-foot">
              <span className="field-error">{errors.title}</span>
              <span className="counter">{form.title.length}/80</span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              rows="4"
              maxLength={500}
              placeholder="Edition, condition, why you're selling, where to meet…"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
            <div className="field-foot">
              <span className="field-error">{errors.description}</span>
              <span className="counter">{form.description.length}/500</span>
            </div>
          </div>

          <div className="field">
            <label>I want to</label>
            <div className="pill-group">
              {TYPES.map((t) => (
                <button
                  type="button"
                  key={t.value}
                  className={`pill ${form.type === t.value ? 'active' : ''}`}
                  onClick={() => update('type', t.value)}
                >
                  {t.value === 'sell' ? '💰 Sell' : t.value === 'exchange' ? '🔄 Exchange' : '🎁 Give away'}
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="category">Category</label>
              <select id="category" value={form.category} onChange={(e) => update('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="condition">Condition</label>
              <select id="condition" value={form.condition} onChange={(e) => update('condition', e.target.value)}>
                {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>

          {form.type === 'sell' && (
            <div className="field">
              <label htmlFor="price">Price (₹)</label>
              <input
                id="price"
                type="number"
                min="0"
                placeholder="250"
                value={form.price}
                onChange={(e) => update('price', e.target.value)}
              />
              <div className="field-foot">
                <span className="field-error">{errors.price}</span>
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="imageUrl">Image link (optional)</label>
            <input
              id="imageUrl"
              placeholder="https://example.com/photo.jpg"
              value={form.imageUrl}
              onChange={(e) => update('imageUrl', e.target.value)}
            />
            <div className="field-foot">
              <span className="field-error">{errors.imageUrl}</span>
            </div>
          </div>

          <div className="action-row">
            <button className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Publish listing'}
            </button>
            <Link to="/dashboard" className="btn btn-outline">Cancel</Link>
          </div>
        </form>

        <aside className="preview-col">
          <h3>Live preview</h3>
          <p className="muted">This is how buyers will see your listing.</p>
          <div className="preview-wrap">
            <ProductCard key={form.imageUrl} product={preview} />
          </div>
        </aside>
      </div>
    </div>
  );
}