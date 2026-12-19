import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page">
      <div className="empty">
        <div className="empty-icon">🧭</div>
        <h3>Page not found</h3>
        <p>The page you are looking for doesn't exist or has moved.</p>
        <Link to="/" className="btn btn-primary">Go to home</Link>
      </div>
    </div>
  );
}