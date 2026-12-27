import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const STORAGE_KEY = 'wondertoy_cart_v1';

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  // Sync with server when user logs in
  useEffect(() => {
    if (!user) return;
    if (items.length > 0) {
      apiRequest('/cart', {
        method: 'PUT',
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      }).catch(() => {});
    } else {
      apiRequest('/cart')
        .then((data) => {
          if (data.items?.length) {
            setItems(
              data.items.map((row) => ({
                productId: row.product_id,
                name: row.name,
                slug: row.slug,
                price: Number(row.price),
                stock: row.stock,
                image: Array.isArray(row.images) ? row.images[0] : null,
                ageGroup: row.age_group,
                quantity: row.quantity,
              }))
            );
          }
        })
        .catch(() => {});
    }
  }, [user?.id]);

  const syncServer = (nextItems) => {
    if (!user) return;
    apiRequest('/cart', {
      method: 'PUT',
      body: JSON.stringify({
        items: nextItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      }),
    }).catch(() => {});
  };

  const addItem = (product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      const maxStock = product.stock ?? 99;
      let next;
      if (existing) {
        const newQty = Math.min(existing.quantity + qty, maxStock);
        next = prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: newQty, stock: maxStock } : i
        );
      } else {
        const image = Array.isArray(product.images) ? product.images[0] : product.image;
        next = [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            slug: product.slug,
            price: Number(product.price),
            stock: maxStock,
            image,
            ageGroup: product.age_group,
            quantity: Math.min(qty, maxStock),
          },
        ];
      }
      syncServer(next);
      return next;
    });
  };

  const updateQuantity = (productId, quantity) => {
    setItems((prev) => {
      let next;
      if (quantity <= 0) {
        next = prev.filter((i) => i.productId !== productId);
      } else {
        next = prev.map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.min(quantity, i.stock ?? 99) }
            : i
        );
      }
      syncServer(next);
      return next;
    });
  };

  const removeItem = (productId) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.productId !== productId);
      syncServer(next);
      return next;
    });
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem(STORAGE_KEY);
    if (user) {
      apiRequest('/cart', { method: 'PUT', body: JSON.stringify({ items: [] }) }).catch(() => {});
    }
  };

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, itemCount, subtotal, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
