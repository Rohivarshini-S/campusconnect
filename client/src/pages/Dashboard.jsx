import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import ConfirmModal from '../components/ConfirmModal';
import ProductCard from '../components/ProductCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import { CATEGORY_ICONS, idOf, listFrom, priceLabel, timeAgo } from '../utils';

const TAB_KEYS = ['listings', 'received', 'sent', 'wishlist'];

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const { items: wishlist } = useWishlist();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState([]);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // The active tab lives in the URL (?tab=received) so links can open a specific tab.
  const requested = searchParams.get('tab');
  const tab = TAB_KEYS.includes(requested) ? requested : 'listings';
  const setTab = (key) => setSearchParams({ tab: key });

  const loadAll = useCallback(async () => {
    try {
      const [mine, rec, snt] = await Promise.all([
        api.get('/products/mine'),
        api.get('/requests/received'),
        api.get('/requests/sent'),
      ]);
      setListings(listFrom(mine.data, 'products'));
      setReceived(listFrom(rec.data, 'requests'));
      setSent(listFrom(snt.data, 'requests'));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
    window.addEventListener('focus', loadAll); // refresh when returning to this tab
    return () => window.removeEventListener('focus', loadAll);
  }, [loadAll]);

  const respond = async (request, status) => {
    setBusyId(request._id);
    try {
      await api.put(`/requests/${request._id}`, { status });
      toast.success(
        status === 'accepted'
          ? 'Request accepted. The item is now marked as sold.'
          : 'Request rejected'
      );
      await loadAll(); // accepting changes the listing + other requests, so reload everything
      window.dispatchEvent(new Event('requests-changed')); // tells the navbar badge to update
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/products/${toDelete._id}`);
      setListings((list) => list.filter((p) => p._id !== toDelete._id)); // instant UI update
      toast.success('Listing deleted');
      setToDelete(null);
      loadAll();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setDeleting(false);
    }
  };

  const pendingFor = (productId) =>
    received.filter((r) => idOf(r.product) === productId && r.status === 'pending').length;

  const wishlistProducts = wishlist.filter((p) => p && typeof p === 'object');
  const activeCount = listings.filter((p) => p.status !== 'sold').length;
  const soldCount = listings.filter((p) => p.status === 'sold').length;
  const pendingReceived = received.filter((r) => r.status === 'pending').length;
  const pendingSent = sent.filter((r) => r.status === 'pending').length;

  const tabCounts = {
    listings: listings.length,
    received: received.length,
    sent: sent.length,
    wishlist: wishlistProducts.length,
  };
  const tabLabels = {
    listings: 'My listings',
    received: 'Requests received',
    sent: 'Requests sent',
    wishlist: 'Wishlist',
  };

  return (
    <div className="container page">
      <div className="dash-header">
        <div>
          <h1 className="page-title">Hi, {user.name?.split(' ')[0]} 👋</h1>
          <p className="muted">🏫 {user.college} · {user.email}</p>
        </div>
        <Link to="/products/new" className="btn btn-primary">+ Sell an item</Link>
      </div>

      <div className="stats">
        <div className="card stat-card"><span>📦</span><div><strong>{activeCount}</strong><small>Active listings</small></div></div>
        <div className="card stat-card"><span>✅</span><div><strong>{soldCount}</strong><small>Items sold</small></div></div>
        <div className="card stat-card"><span>📥</span><div><strong>{pendingReceived}</strong><small>Pending requests</small></div></div>
        <div className="card stat-card"><span>📤</span><div><strong>{pendingSent}</strong><small>Awaiting reply</small></div></div>
      </div>

      <div className="tabs">
        {TAB_KEYS.map((key) => (
          <button key={key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            {tabLabels[key]}
            <span className="tab-count">{tabCounts[key]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="skeleton skeleton-list" />
      ) : (
        <>
          {/* ---------- My listings ---------- */}
          {tab === 'listings' &&
            (listings.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📦</div>
                <h3>You haven't listed anything yet</h3>
                <p>Got an old textbook or a spare calculator? Someone on campus needs it.</p>
                <Link to="/products/new" className="btn btn-primary">+ List your first item</Link>
              </div>
            ) : (
              <div className="row-list">
                {listings.map((p) => (
                  <div className="card row-card" key={p._id}>
                    <Link to={`/products/${p._id}`} className="row-thumb">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
                      ) : (
                        <span>{CATEGORY_ICONS[p.category] || '📦'}</span>
                      )}
                    </Link>
                    <div className="row-main">
                      <Link to={`/products/${p._id}`} className="row-title">{p.title}</Link>
                      <div className="row-sub">
                        <strong>{priceLabel(p)}</strong>
                        <span>• {p.category}</span>
                        <span>• {timeAgo(p.createdAt)}</span>
                      </div>
                      <div className="row-sub">
                        <StatusBadge status={p.status || 'available'} />
                        {pendingFor(p._id) > 0 && (
                          <button className="link-btn" onClick={() => setTab('received')}>
                            {pendingFor(p._id)} pending request{pendingFor(p._id) > 1 ? 's' : ''}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="row-actions">
                      <Link to={`/products/${p._id}/edit`} className="btn btn-outline btn-sm">Edit</Link>
                      <button className="btn btn-danger btn-sm" onClick={() => setToDelete(p)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {/* ---------- Requests received ---------- */}
          {tab === 'received' &&
            (received.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📥</div>
                <h3>No requests yet</h3>
                <p>When someone asks for one of your items, it will show up here.</p>
              </div>
            ) : (
              <div className="row-list">
                {received.map((r) => (
                  <div className="card request-card" key={r._id}>
                    <div className="request-head">
                      <div>
                        <Link to={`/products/${idOf(r.product)}`} className="row-title">
                          {r.product?.title || 'Item'}
                        </Link>
                        <div className="row-sub">
                          <span>From <strong>{r.requester?.name || 'a student'}</strong></span>
                          {r.requester?.college && <span>• 🏫 {r.requester.college}</span>}
                          <span>• {timeAgo(r.createdAt)}</span>
                        </div>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    {r.message && <p className="quote">“{r.message}”</p>}
                    {r.status === 'pending' && (
                      <div className="action-row">
                        <button className="btn btn-primary btn-sm" disabled={busyId === r._id} onClick={() => respond(r, 'accepted')}>
                          {busyId === r._id ? 'Working…' : '✓ Accept'}
                        </button>
                        <button className="btn btn-outline btn-sm" disabled={busyId === r._id} onClick={() => respond(r, 'rejected')}>
                          ✕ Reject
                        </button>
                      </div>
                    )}
                    {r.status === 'accepted' && r.requester?.email && (
                      <p className="muted">Contact the buyer at <strong>{r.requester.email}</strong> to arrange the hand-over.</p>
                    )}
                  </div>
                ))}
              </div>
            ))}

          {/* ---------- Requests sent ---------- */}
          {tab === 'sent' &&
            (sent.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">📤</div>
                <h3>You haven't requested anything</h3>
                <p>Browse items and send a request to a seller.</p>
                <Link to="/" className="btn btn-primary">Browse items</Link>
              </div>
            ) : (
              <div className="row-list">
                {sent.map((r) => (
                  <div className="card request-card" key={r._id}>
                    <div className="request-head">
                      <div>
                        <Link to={`/products/${idOf(r.product)}`} className="row-title">
                          {r.product?.title || 'Item'}
                        </Link>
                        <div className="row-sub">
                          <span>Seller: <strong>{r.seller?.name || 'Student'}</strong></span>
                          <span>• {timeAgo(r.createdAt)}</span>
                        </div>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    {r.message && <p className="quote">“{r.message}”</p>}
                    {r.status === 'accepted' && (
                      <p className="success-note">
                        🎉 Accepted!{r.seller?.email ? ` Contact the seller at ${r.seller.email}.` : ' The seller will contact you.'}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ))}

          {/* ---------- Wishlist ---------- */}
          {tab === 'wishlist' &&
            (wishlistProducts.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">♡</div>
                <h3>Your wishlist is empty</h3>
                <p>Tap the heart on any item to save it for later.</p>
                <Link to="/" className="btn btn-primary">Browse items</Link>
              </div>
            ) : (
              <div className="grid">
                {wishlistProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            ))}
        </>
      )}

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Delete this listing?"
        message={`"${toDelete?.title}" will be permanently removed.`}
        confirmText="Yes, delete"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}