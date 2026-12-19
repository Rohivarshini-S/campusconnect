import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STRENGTH_LABELS = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];

const passwordStrength = (pw) => {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
};

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ name: '', email: '', college: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const strength = passwordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) return setError('Please enter your full name');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Please enter a valid email address');
    if (!form.college.trim()) return setError('Please enter your college name');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');

    setLoading(true);
    try {
      const profile = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        college: form.college.trim(),
        password: form.password,
      });
      toast.success(`Welcome to CampusConnect, ${profile.name}!`);
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-side">
        <h2>Join your campus marketplace 🎓</h2>
        <p>Create a free account and start trading with students from your college.</p>
        <ul>
          <li>✔ List items in under a minute</li>
          <li>✔ Save favourites to your wishlist</li>
          <li>✔ Manage everything from one dashboard</li>
        </ul>
      </div>

      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Create account</h1>
        <p className="muted">It only takes a minute.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" placeholder="Asha Kumar" value={form.name} onChange={handleChange} />
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="you@college.edu" value={form.email} onChange={handleChange} />
        </div>

        <div className="field">
          <label htmlFor="college">College</label>
          <input id="college" name="college" placeholder="ABC College" value={form.college} onChange={handleChange} />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" placeholder="Min 6 characters" value={form.password} onChange={handleChange} />
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" placeholder="Repeat password" value={form.confirm} onChange={handleChange} />
          </div>
        </div>

        {form.password && (
          <div className="strength">
            <div className="strength-bar">
              <span className={`s-${strength}`} style={{ width: `${(Math.max(strength, 1) / 4) * 100}%` }} />
            </div>
            <small>Password strength: {STRENGTH_LABELS[strength]}</small>
          </div>
        )}

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}