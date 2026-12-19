import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import ConfirmModal from '../components/ConfirmModal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import { CATEGORY_ICONS, idOf, listFrom, priceLabel, timeAgo, typeLabel } from '../utils';

const ACTION_LABEL = {
  sell: 'Request to buy',
  exchange: 'Propose an exchange',
  free: 'Claim this item',
};

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, userId, isAdmin } = useAuth();
  const { has, toggle } = useWishlist();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const [myRequest, setMyRequest] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load the product
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/products/${id}`);
        if (!cancelled) setProduct(data.product || data);
      } catch (err) {
        if (!cancelled) setError(errMsg(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Did this user already send a request for this product?
  const loadMyRequest = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/requests/sent');
      const found = listFrom(data, 'requests').find((r) => idOf(r.product) === id);
      setMyRequest(found || null);
    } catch {
      /* ignore */
    }
  }, [user, id]);

  useEffect(() => {
    loadMyRequest();
  }, [loadMyRequest]);

  const sendRequest = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post('/requests', { productId: id, message: message.trim() });
      toast.success('Request sent! The seller will see it on their dashboard.');
      setMessage('');
      await loadMyRequest();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  };

  const deleteProduct = async () => {
    setDeleting(true);
    try {
      await api.delete(`/products/${id}`);
      toast.success('Listing deleted');
      navigate('/dashboard');
    } catch (err) {
      toast.error(errMsg(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="container page">
        <div className="skeleton skeleton-detail" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || 'Item not found'}</div>
        <Link to="/" className="btn btn-outline">← Back to browse</Link>
      </div>
    );
  }

  const isOwner = Boolean(userId) && idOf(product.seller) === userId;
  const sold = product.status === 'sold';
  const saved = has(product._id);
  const showImage = product.imageUrl && !imgFailed;

  return (
    <div className="container page">
      <Link to="/" className="back-link">← Back to browse</Link>

      <div className="details-grid">
        <div className="details-image card">
          {showImage ? (
            <img src={product.imageUrl} alt={product.title} onError={() => setImgFailed(true)} />
          ) : (
            <div className="img-placeholder big">{CATEGORY_ICONS[product.category] || '📦'}</div>
          )}
          <span className={`tag tag-${product.type}`}>{typeLabel(product.type)}</span>
          {sold && <span className="sold-ribbon">SOLD</span>}
        </div>

        <div className="details-info">
          <div className="details-top">
            <span className="muted">{product.category}</span>
            <button
              className={`btn btn-outline btn-sm ${saved ? 'saved' : ''}`}
              onClick={() => toggle(product)}
            >
              {saved ? '♥ Saved' : '♡ Save'}
            </button>
          </div>

          <h1>{product.title}</h1>
          <div className="details-price">{priceLabel(product)}</div>

          <div className="meta-list">
            <div><span>Condition</span><strong className="capitalize">{product.condition}</strong></div>
            <div><span>Status</span><StatusBadge status={product.status || 'available'} /></div>
            <div><span>Listed</span><strong>{timeAgo(product.createdAt)}</strong></div>
          </div>

          <h3>Description</h3>
          <p className="description">{product.description}</p>

          <div className="seller-card">
            <span className="avatar big">{product.seller?.name?.charAt(0).toUpperCase() || '?'}</span>
            <div>
              <strong>{product.seller?.name || 'Seller'}</strong>
              <div className="muted">🏫 {product.seller?.college || 'Campus'}</div>
            </div>
          </div>

          <div className="card action-card">
            {isOwner ? (
              <>
                <h3>This is your listing</h3>
                <p className="muted">Edit it, or check your dashboard for incoming requests.</p>
                <div className="action-row">
                  <Link to={`/products/${product._id}/edit`} className="btn btn-primary">Edit listing</Link>
                  <Link to="/dashboard?tab=received" className="btn btn-outline">View requests</Link>
                  <button className="btn btn-danger" onClick={() => setConfirmDelete(true)}>Delete</button>
                </div>
              </>
            ) : sold ? (
              <>
                <h3>Sold</h3>
                <p className="muted">This item is no longer available. Browse similar items instead.</p>
                <Link to="/" className="btn btn-outline">Browse items</Link>
              </>
            ) : !user ? (
              <>
                <h3>Interested?</h3>
                <p className="muted">Log in to contact the seller.</p>
                <Link to="/login" state={{ from: `/products/${id}` }} className="btn btn-primary">
                  Log in to continue
                </Link>
              </>
            ) : myRequest ? (
              <>
                <h3>You have requested this item</h3>
                <p>Status: <StatusBadge status={myRequest.status} /></p>
                {myRequest.message && <p className="quote">“{myRequest.message}”</p>}
                <p className="muted">Sent {timeAgo(myRequest.createdAt)}. Track it in your dashboard.</p>
                <Link to="/dashboard?tab=sent" className="btn btn-outline">View my requests</Link>
              </>
            ) : (
              <form onSubmit={sendRequest}>
                <h3>{ACTION_LABEL[product.type]}</h3>
                <p className="muted">Add a short message for the seller (optional).</p>
                <textarea
                  rows="3"
                  maxLength={300}
                  placeholder="Hi! Is this still available? I can meet near the library."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <div className="counter">{message.length}/300</div>
                <button className="btn btn-primary btn-block" disabled={sending}>
                  {sending ? 'Sending…' : ACTION_LABEL[product.type]}
                </button>
              </form>
            )}

            {isAdmin && !isOwner && (
              <button className="btn btn-danger btn-block admin-delete" onClick={() => setConfirmDelete(true)}>
                Delete listing (admin)
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Delete this listing?"
        message="This cannot be undone. Any requests for this item will no longer be usable."
        confirmText="Yes, delete"
        danger
        loading={deleting}
        onConfirm={deleteProduct}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}