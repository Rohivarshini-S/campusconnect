import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CATEGORY_ICONS, TYPES, listFrom } from '../utils';

const EMPTY = { search: '', category: '', type: '', minPrice: '', maxPrice: '', sort: 'newest' };

function SkeletonGrid() {
  return (
    <div className="grid">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="card skeleton-card">
          <div className="skeleton sk-img" />
          <div className="skeleton sk-line" />
          <div className="skeleton sk-line short" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(EMPTY);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const update = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY);

  // Live search: whenever any filter changes, wait 350ms (debounce) then fetch.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== '') params[key] = value;
        });
        const { data } = await api.get('/products', { params });
        if (!cancelled) setProducts(listFrom(data, 'products'));
      } catch (err) {
        if (!cancelled) setError(errMsg(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, refreshKey]);

  // Refresh the list when the user comes back to this browser tab.
  useEffect(() => {
    const onFocus = () => setRefreshKey((k) => k + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <h1>
            Buy, sell, swap &amp; give away <span>right on campus</span>
          </h1>
          <p>
            CampusConnect is the student-only marketplace for books, gadgets,
            lab coats and hostel essentials.
          </p>

          <div className="hero-search">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search for books, calculators, lab coats…"
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
            />
            {filters.search && (
              <button onClick={() => update('search', '')} aria-label="Clear search">
                ✕
              </button>
            )}
          </div>

          {!user && (
            <div className="hero-cta">
              <Link to="/register" className="btn btn-white">Join free</Link>
              <Link to="/login" className="btn btn-ghost-light">I already have an account</Link>
            </div>
          )}
        </div>
      </section>

      <div className="container page">
        <div className="chips">
          <button
            className={`chip ${filters.category === '' ? 'active' : ''}`}
            onClick={() => update('category', '')}
          >
            ✨ All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={`chip ${filters.category === c ? 'active' : ''}`}
              onClick={() => update('category', filters.category === c ? '' : c)}
            >
              {CATEGORY_ICONS[c]} {c}
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div className="pill-group">
            <button
              className={`pill ${filters.type === '' ? 'active' : ''}`}
              onClick={() => update('type', '')}
            >
              All types
            </button>
            {TYPES.map((t) => (
              <button
                key={t.value}
                className={`pill ${filters.type === t.value ? 'active' : ''}`}
                onClick={() => update('type', filters.type === t.value ? '' : t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="toolbar-right">
            <div className="price-inputs">
              <input
                type="number"
                min="0"
                placeholder="Min ₹"
                value={filters.minPrice}
                onChange={(e) => update('minPrice', e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                min="0"
                placeholder="Max ₹"
                value={filters.maxPrice}
                onChange={(e) => update('maxPrice', e.target.value)}
              />
            </div>
            <select value={filters.sort} onChange={(e) => update('sort', e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="priceAsc">Price: low to high</option>
              <option value="priceDesc">Price: high to low</option>
            </select>
          </div>
        </div>

        <div className="results-head">
          <h2>{filters.category || 'All items'}</h2>
          <div className="results-info">
            <span>
              {loading ? 'Searching…' : `${products.length} item${products.length === 1 ? '' : 's'} found`}
            </span>
            {hasFilters && (
              <button className="link-btn" onClick={() => setFilters(EMPTY)}>
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading && products.length === 0 ? (
          <SkeletonGrid />
        ) : products.length === 0 && !error ? (
          <div className="empty">
            <div className="empty-icon">🛍️</div>
            <h3>No items found</h3>
            <p>
              {hasFilters
                ? 'Try changing or clearing your filters.'
                : 'Nothing has been listed yet. Be the first to post something!'}
            </p>
            <Link to="/products/new" className="btn btn-primary">+ Sell an item</Link>
          </div>
        ) : (
          <div className={`grid ${loading ? 'grid-loading' : ''}`}>
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}

        <section className="how">
          <h2>How CampusConnect works</h2>
          <div className="how-grid">
            <div className="card how-card">
              <div className="how-num">1</div>
              <h3>List your item</h3>
              <p>Post a book, gadget or hostel item in under a minute. Sell it, swap it or give it away.</p>
            </div>
            <div className="card how-card">
              <div className="how-num">2</div>
              <h3>Get requests</h3>
              <p>Classmates send you a request with a message. You review them from your dashboard.</p>
            </div>
            <div className="card how-card">
              <div className="how-num">3</div>
              <h3>Accept &amp; meet</h3>
              <p>Accept one request and the item is marked sold. Meet on campus to hand it over.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}