import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { isGercepFreshItem } from '@/utils/format';

const CartContext = createContext(null);
const CART_KEY = 'mahatani_cart';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = (product, quantity = 1) => {
    if (!product) return;
    if (product.stock <= 0) {
      toast.error('Stok produk sedang habis');
      return;
    }

    const effectivePrice =
      product.discount_price && Number(product.discount_price) > 0
        ? Number(product.discount_price)
        : Number(product.price);

    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        if (nextQty === existing.quantity) {
          toast.error('Jumlah melebihi stok tersedia');
          return prev;
        }
        toast.success(`"${product.name}" diperbarui di keranjang`);
        return prev.map((i) =>
          i.product_id === product.id
            ? {
                ...i,
                quantity: nextQty,
                stock: product.stock,
                category_id: product.category_id ?? i.category_id,
                category_name: product.category_name ?? i.category_name,
                category_slug: product.category_slug ?? i.category_slug,
                category_has_membership:
                  product.category_has_membership ?? i.category_has_membership,
              }
            : i
        );
      }

      toast.success(`"${product.name}" ditambahkan ke keranjang`);
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          slug: product.slug,
          unit: product.unit,
          price: effectivePrice,
          original_price: Number(product.price),
          image: product.primary_image || product.images?.[0]?.image_url || null,
          stock: product.stock,
          category_id: product.category_id || null,
          category_name: product.category_name || null,
          category_slug: product.category_slug || null,
          category_has_membership: Boolean(product.category_has_membership),
          quantity: Math.min(product.stock, quantity),
        },
      ];
    });
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        const clamped = Math.min(item.stock || 999, Math.max(1, quantity));
        return { ...item, quantity: clamped };
      })
    );
  };

  const removeFromCart = (productId) => {
    setItems((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const summary = useMemo(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    let subtotal = 0;
    let gercepFreshSubtotal = 0;
    let otherSubtotal = 0;

    for (const item of items) {
      const line = item.price * item.quantity;
      subtotal += line;
      if (isGercepFreshItem(item)) {
        gercepFreshSubtotal += line;
      } else {
        otherSubtotal += line;
      }
    }

    return { totalItems, subtotal, gercepFreshSubtotal, otherSubtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems: summary.totalItems,
        subtotal: summary.subtotal,
        gercepFreshSubtotal: summary.gercepFreshSubtotal,
        otherSubtotal: summary.otherSubtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
