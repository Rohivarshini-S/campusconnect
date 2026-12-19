// Shared constants and small helper functions used across the app.

export const CATEGORIES = [
  'Books',
  'Electronics',
  'Stationery',
  'Lab Coats',
  'Hostel Essentials',
  'Other',
];

export const CATEGORY_ICONS = {
  Books: '📚',
  Electronics: '💻',
  Stationery: '✏️',
  'Lab Coats': '🥼',
  'Hostel Essentials': '🛏️',
  Other: '📦',
};

export const TYPES = [
  { value: 'sell', label: 'For sale' },
  { value: 'exchange', label: 'Exchange' },
  { value: 'free', label: 'Free' },
];

export const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

// Works whether a field is a populated object ({_id, name}) or just an id string.
export const idOf = (x) => (x && typeof x === 'object' ? x._id || x.id : x);

// Works whether the API returns an array or an object like { products: [...] }.
export const listFrom = (data, key) =>
  Array.isArray(data) ? data : data?.[key] || [];

export const priceLabel = (p) => {
  if (p.type === 'free') return 'Free';
  if (p.type === 'exchange') return 'Exchange';
  return `₹${Number(p.price).toLocaleString('en-IN')}`;
};

export const typeLabel = (type) =>
  TYPES.find((t) => t.value === type)?.label || type;

export const timeAgo = (date) => {
  if (!date) return '';
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [name, size] of units) {
    const n = Math.floor(seconds / size);
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
  }
  return 'just now';
};