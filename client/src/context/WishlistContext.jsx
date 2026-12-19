import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { idOf, listFrom } from '../utils';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      setItems(listFrom(data, 'wishlist'));
    } catch {
      /* ignore: wishlist just stays empty */
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const has = (productId) => items.some((p) => idOf(p) === productId);

  // Optimistic update: change the UI first, then tell the server.
  // If the server fails, reload the real list to undo the change.
  const toggle = async (product) => {
    if (!user) {
      toast.error('Please log in to save items to your wishlist');
      return;
    }
    const id = product._id;
    const wasSaved = has(id);
    setItems((prev) =>
      wasSaved ? prev.filter((p) => idOf(p) !== id) : [product, ...prev]
    );
    try {
      if (wasSaved) await api.delete(`/wishlist/${id}`);
      else await api.post(`/wishlist/${id}`);
      toast.success(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (err) {
      toast.error(errMsg(err));
      load();
    }
  };

  return (
    <WishlistContext.Provider value={{ items, has, toggle, reload: load }}>
      {children}
    </WishlistContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => useContext(WishlistContext);