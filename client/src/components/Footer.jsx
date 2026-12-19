import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <div className="brand">🎓 <span>CampusConnect</span></div>
          <p>The student-only marketplace to buy, sell, exchange or give away items on campus.</p>
        </div>
        <div className="footer-links">
          <Link to="/">Browse items</Link>
          <Link to="/products/new">Sell an item</Link>
          <Link to="/dashboard">Dashboard</Link>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} CampusConnect · Built with MongoDB, Express, React &amp; Node
      </div>
    </footer>
  );
}