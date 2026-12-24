import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { useSesioni } from '@/auth/sesioni';
import { effectivePriceCents } from '@/types/product';
import type { CartItem, MenuItem, Product } from '@/types';

const CART_STORAGE_KEY = '@aplikacioni-im/cart-v2';
const LEGACY_CART_STORAGE_KEY = '@aplikacioni-im/cart-v1';
export const MAX_ITEM_QUANTITY = 20;

type CartState = {
  items: CartItem[];
  restaurantId: string | null;
};

type CartAction =
  | { type: 'HYDRATE'; state: CartState }
  | { type: 'ADD_ITEM'; item: MenuItem; restaurantId: string }
  | { type: 'UPDATE_QTY'; itemId: string; delta: number }
  | { type: 'REMOVE_ITEM'; itemId: string }
  | { type: 'SET_NOTE'; itemId: string; note: string }
  | { type: 'SYNC_PRODUCTS'; products: Product[] }
  | { type: 'CLEAR' }
  | { type: 'SET_RESTAURANT'; restaurantId: string | null };

const initialState: CartState = { items: [], restaurantId: null };

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;

  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.description === 'string' &&
    typeof item.ingredients === 'string' &&
    typeof item.priceCents === 'number' &&
    Number.isFinite(item.priceCents) &&
    typeof item.category === 'string' &&
    typeof item.isAvailable === 'boolean' &&
    Number.isInteger(item.quantity) &&
    (item.quantity as number) > 0 &&
    typeof item.restaurantId === 'string' &&
    (item.note === undefined || typeof item.note === 'string') &&
    (item.isOffer === undefined || typeof item.isOffer === 'boolean') &&
    (item.offerPriceCents === undefined ||
      item.offerPriceCents === null ||
      (typeof item.offerPriceCents === 'number' &&
        Number.isFinite(item.offerPriceCents))) &&
    (item.imageUrl === undefined || typeof item.imageUrl === 'string') &&
    (item.image === undefined || typeof item.image === 'string')
  );
}

function normalizeCartItem(value: unknown): CartItem | null {
  if (!isCartItem(value)) return null;
  const item = value as CartItem & Record<string, unknown>;
  const imageUrl =
    typeof item.imageUrl === 'string'
      ? item.imageUrl
      : typeof item.image === 'string'
        ? item.image
        : '';
  return {
    ...item,
    quantity: Math.min(item.quantity, MAX_ITEM_QUANTITY),
    description: typeof item.description === 'string' ? item.description : '',
    ingredients: typeof item.ingredients === 'string' ? item.ingredients : '',
    imageUrl,
    image: imageUrl,
    isOffer: item.isOffer === true,
    offerPriceCents:
      typeof item.offerPriceCents === 'number' ? item.offerPriceCents : null,
  };
}

/** Të dhënat e dëmtuara hidhen; përndryshe aplikacioni do të mbetej i bllokuar në çdo hapje. */
function readStoredCart(value: string | null): CartState {
  if (value === null) return initialState;

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return initialState;
  }
  if (typeof parsed !== 'object' || parsed === null) return initialState;

  const cart = parsed as Record<string, unknown>;
  if (!Array.isArray(cart.items)) return initialState;

  const items = cart.items
    .map(normalizeCartItem)
    .filter((item): item is CartItem => item !== null);
  const restaurantId =
    items.length > 0 && typeof cart.restaurantId === 'string' ? cart.restaurantId : null;

  return { items, restaurantId };
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'HYDRATE':
      return action.state;
    case 'ADD_ITEM': {
      const existing = state.items.find(item => item.id === action.item.id);
      if (existing) {
        return {
          ...state,
          items: state.items.map(item =>
            item.id === action.item.id
              ? { ...item, ...action.item, quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + 1) }
              : item
          ),
          restaurantId: action.restaurantId,
        };
      }
      return {
        ...state,
        items: [
          ...state.items,
          { ...action.item, quantity: 1, restaurantId: action.restaurantId },
        ],
        restaurantId: action.restaurantId,
      };
    }
    case 'UPDATE_QTY': {
      const updated = state.items
        .map(item =>
          item.id === action.itemId
            ? {
                ...item,
                quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(0, item.quantity + action.delta)),
              }
            : item
        )
        .filter(item => item.quantity > 0);
      return {
        ...state,
        items: updated,
        restaurantId: updated.length > 0 ? state.restaurantId : null,
      };
    }
    case 'REMOVE_ITEM': {
      const nextItems = state.items.filter(item => item.id !== action.itemId);
      return {
        ...state,
        items: nextItems,
        restaurantId: nextItems.length > 0 ? state.restaurantId : null,
      };
    }
    case 'SET_NOTE':
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.itemId ? { ...item, note: action.note } : item
        ),
      };
    case 'SYNC_PRODUCTS': {
      const byId = new Map(action.products.map(product => [product.id, product]));
      return {
        ...state,
        items: state.items.map(item => {
          const product = byId.get(item.id);
          if (!product) return { ...item, isAvailable: false };
          return { ...item, ...product, image: product.imageUrl };
        }),
      };
    }
    case 'CLEAR':
      return initialState;
    case 'SET_RESTAURANT':
      return { ...state, restaurantId: action.restaurantId };
    default:
      return state;
  }
}

type CartContextValue = {
  items: CartItem[];
  restaurantId: string | null;
  itemCount: number;
  subtotalCents: number;
  totalCents: number;
  isHydrated: boolean;
  hydrationError: string | null;
  persistenceError: string | null;
  addItem: (item: MenuItem, restaurantId: string) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  removeItem: (itemId: string) => void;
  setItemNote: (itemId: string, note: string) => void;
  /** Përditëson çmimet dhe disponueshmërinë; produkti që mungon shënohet i padisponueshëm. */
  syncProducts: (products: Product[]) => void;
  clearCart: () => Promise<boolean>;
  retryHydration: () => void;
  retryPersistence: () => void;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const hydrationAttemptRef = useRef(0);
  const persistenceQueueRef = useRef<Promise<void>>(Promise.resolve());
  const userId = useSesioni().user?.id ?? null;
  const previousUserIdRef = useRef<string | null>(null);

  const persistCart = useCallback((cart: CartState) => {
    const write = persistenceQueueRef.current.then(() =>
      AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    );
    persistenceQueueRef.current = write.catch(() => undefined);
    return write;
  }, []);

  const hydrateCart = useCallback(async () => {
    const attempt = ++hydrationAttemptRef.current;
    try {
      const storedValue =
        (await AsyncStorage.getItem(CART_STORAGE_KEY)) ??
        (await AsyncStorage.getItem(LEGACY_CART_STORAGE_KEY));
      const savedCart = readStoredCart(storedValue);
      if (attempt !== hydrationAttemptRef.current) return;
      dispatch({ type: 'HYDRATE', state: savedCart });
      setPersistenceError(null);
      setIsHydrated(true);
    } catch {
      if (attempt !== hydrationAttemptRef.current) return;
      setHydrationError('Shporta nuk mund të ngarkohet. Kontrollo hapësirën e pajisjes dhe provo përsëri.');
    }
  }, []);

  const retryHydration = useCallback(() => {
    setIsHydrated(false);
    setHydrationError(null);
    void hydrateCart();
  }, [hydrateCart]);

  useEffect(() => {
    const timer = setTimeout(() => void hydrateCart(), 0);
    return () => {
      clearTimeout(timer);
      hydrationAttemptRef.current += 1;
    };
  }, [hydrateCart]);

  /** Zbrazet vetëm kur del një llogari; shporta e vizitorit mbetet pas hyrjes. */
  useEffect(() => {
    if (!isHydrated) return;
    const previousUserId = previousUserIdRef.current;
    previousUserIdRef.current = userId;
    if (previousUserId !== null && previousUserId !== userId) {
      dispatch({ type: 'CLEAR' });
    }
  }, [isHydrated, userId]);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;

    void persistCart(state)
      .then(() => {
        if (active) setPersistenceError(null);
      })
      .catch(() => {
        if (active) {
          setPersistenceError('Shporta nuk u ruajt në pajisje. Provo ta ruash përsëri.');
        }
      });

    return () => {
      active = false;
    };
  }, [isHydrated, persistCart, state]);

  const itemCount = useMemo(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items]
  );

  const subtotalCents = useMemo(
    () =>
      state.items.reduce(
        (sum, item) => sum + effectivePriceCents(item) * item.quantity,
        0
      ),
    [state.items]
  );
  const totalCents = subtotalCents;

  const addItem = useCallback((item: MenuItem, restaurantId: string) => {
    dispatch({ type: 'ADD_ITEM', item, restaurantId });
  }, []);

  const updateQuantity = useCallback((itemId: string, delta: number) => {
    dispatch({ type: 'UPDATE_QTY', itemId, delta });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    dispatch({ type: 'REMOVE_ITEM', itemId });
  }, []);

  const setItemNote = useCallback((itemId: string, note: string) => {
    dispatch({ type: 'SET_NOTE', itemId, note });
  }, []);

  const syncProducts = useCallback((products: Product[]) => {
    dispatch({ type: 'SYNC_PRODUCTS', products });
  }, []);

  const clearCart = useCallback(async () => {
    dispatch({ type: 'CLEAR' });
    try {
      await persistCart(initialState);
      setPersistenceError(null);
      return true;
    } catch {
      setPersistenceError('Porosia u regjistrua, por shporta nuk u pastrua në pajisje.');
      return false;
    }
  }, [persistCart]);

  const retryPersistence = useCallback(async () => {
    try {
      await persistCart(state);
      setPersistenceError(null);
    } catch {
      setPersistenceError('Shporta nuk u ruajt në pajisje. Provo përsëri.');
    }
  }, [persistCart, state]);

  const value = useMemo<CartContextValue>(
    () => ({
      items: state.items,
      restaurantId: state.restaurantId,
      itemCount,
      subtotalCents,
      totalCents,
      isHydrated,
      hydrationError,
      persistenceError,
      addItem,
      updateQuantity,
      removeItem,
      setItemNote,
      syncProducts,
      clearCart,
      retryHydration,
      retryPersistence,
    }),
    [
      addItem,
      clearCart,
      hydrationError,
      isHydrated,
      itemCount,
      persistenceError,
      retryPersistence,
      retryHydration,
      state.items,
      state.restaurantId,
      subtotalCents,
      totalCents,
      updateQuantity,
      removeItem,
      setItemNote,
      syncProducts,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return context;
}
