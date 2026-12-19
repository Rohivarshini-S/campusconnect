import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { CATEGORY_ICONS, priceLabel, timeAgo, typeLabel } from '../utils';

export default function ProductCard({ product }) {
  const { has, toggle } = useWishlist();
  const [imgFailed, setImgFailed] = useState(false);
  const saved = has(product._id);
  const showImage = product.imageUrl && !imgFailed;
  const sold = product.status === 'sold';

  return (
    <article className={`card product-card ${sold ? 'is-sold' : ''}`}>
      <Link to={`/products/${product._id}`} className="pc-image">
        {showImage ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="img-placeholder">{CATEGORY_ICONS[product.category] || '📦'}</div>
        )}
        <span className={`tag tag-${product.type}`}>{typeLabel(product.type)}</span>
        {sold && <span className="sold-ribbon">SOLD</span>}
      </Link>

      <button
        className={`wish-btn ${saved ? 'active' : ''}`}
        onClick={() => toggle(product)}
        aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        {saved ? '♥' : '♡'}
      </button>

      <div className="pc-body">
        <div className="pc-price">{priceLabel(product)}</div>
        <Link to={`/products/${product._id}`} className="pc-title">
          {product.title}
        </Link>
        <div className="pc-meta">
          <span>{product.category}</span>
          <span>•</span>
          <span className="capitalize">{product.condition}</span>
        </div>
        <div className="pc-footer">
          <span>🏫 {product.seller?.college || product.seller?.name || 'Campus'}</span>
          <span>{timeAgo(product.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}