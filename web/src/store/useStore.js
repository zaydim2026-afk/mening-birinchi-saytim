import { create } from 'zustand';
import { playerState, resetPlayer } from '../three/playerState.js';
import { shapeOf } from '../three/layout.js';
import { sound, DEFAULT_VOLUMES } from '../lib/sound.js';

const CART_KEY = 'tezbozor3d:cart';
const SETTINGS_KEY = 'tezbozor3d:settings';

const DEFAULT_SETTINGS = {
  quality: 'high',
  sound: true,
  music: true,
  footsteps: true,
  realMode: false,
  volumes: { ...DEFAULT_VOLUMES },
};

function readSettings() {
  const saved = readJson(SETTINGS_KEY, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    volumes: { ...DEFAULT_VOLUMES, ...(saved.volumes || {}) },
  };
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* localStorage to'lgan bo'lishi mumkin */
  }
}

function lockPointer(active) {
  try {
    if (active) return;
    if (document.pointerLockElement) document.exitPointerLock();
  } catch {
    /* brauzer ruxsat bermadi */
  }
}

export const useStore = create((set, get) => ({
  phase: 'loading',
  ready: false,
  loadError: '',
  loadingStarted: false,
  products: [],
  categories: [],
  promoSigns: [],
  storeName: 'TEZ BOZOR',
  cashier: { ism: 'Kassir', id: 'K-01' },
  cart: readJson(CART_KEY, []),
  settings: readSettings(),

  hoveredId: null,
  hoverScreen: null,
  cartOpen: false,
  searchOpen: false,
  settingsOpen: false,
  kassaOpen: false,
  receiptOpen: false,
  realFormOpen: false,
  routeTarget: null,
  nearKassa: false,
  scan: null,
  order: null,
  flies: [],
  toast: null,

  async load(force = false) {
    if (get().loadingStarted && !force) return;
    set({ loadingStarted: true, loadError: '' });
    try {
      const res = await fetch('/api/store/bootstrap', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Server javob bermadi');
      const data = await res.json();
      const products = Array.isArray(data.products) ? data.products : [];
      if (!products.length) throw new Error('Katalog bo‘sh');
      set({
        products,
        categories: Array.isArray(data.categories) ? data.categories : [],
        promoSigns: Array.isArray(data.promoSigns) ? data.promoSigns : [],
        cashier: data.cashier || { ism: 'Kassir', id: 'K-01' },
        storeName: data.settings?.dokon_nomi || 'TEZ BOZOR',
        ready: true,
      });
    } catch (error) {
      set({ loadError: error.message || 'Do‘kon yuklanmadi', loadingStarted: false });
    }
  },

  start() {
    sound.init();
    set({ phase: 'playing' });
  },

  setSetting(key, value) {
    const settings = { ...get().settings, [key]: value };
    set({ settings });
    saveJson(SETTINGS_KEY, settings);
    if (key === 'sound' || key === 'music') sound.setEnabled(settings.sound);
    sound.click();
  },

  setVolume(key, value) {
    const settings = {
      ...get().settings,
      volumes: { ...get().settings.volumes, [key]: value },
    };
    set({ settings });
    saveJson(SETTINGS_KEY, settings);
    sound.setVolumes(settings.volumes);
  },

  notify(text) {
    const id = Date.now() + Math.random();
    set({ toast: { text, id } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2400);
  },

  productById(id) {
    return get().products.find((p) => String(p.id) === String(id)) || null;
  },

  addToCart(id, screen) {
    if (get().phase !== 'playing') return;
    const product = get().productById(id);
    if (!product) return;
    const stock = Number(product.sklad);
    if (Number.isFinite(stock) && stock <= 0) {
      get().notify(`${product.nom} tugadi`);
      return;
    }
    const cart = get().cart.map((row) => ({ ...row }));
    const row = cart.find((item) => String(item.id) === String(id));
    if (row) {
      if (Number.isFinite(stock) && row.qty >= stock) {
        get().notify('Skladda ko‘proq qolmagan');
        return;
      }
      row.qty += 1;
    } else {
      cart.push({ id: product.id, qty: 1 });
    }
    set({ cart });
    saveJson(CART_KEY, cart);
    const category = get().categories.find((c) => c.slug === product.kategoriya);
    sound.pickup(shapeOf(product, category));
    setTimeout(() => sound.putInCart(), 170);
    if (screen) {
      const fly = {
        key: `${Date.now()}-${Math.random()}`,
        x: screen.x,
        y: screen.y,
        color: product.rang || '#E30613',
        thumb: null,
      };
      set((state) => ({ flies: [...state.flies, fly].slice(-6) }));
      setTimeout(() => {
        set((state) => ({ flies: state.flies.filter((f) => f.key !== fly.key) }));
      }, 720);
    }
  },

  incQty(id) {
    const product = get().productById(id);
    const cart = get().cart.map((row) => {
      if (String(row.id) !== String(id)) return row;
      const stock = Number(product?.sklad);
      const next = Number.isFinite(stock) ? Math.min(row.qty + 1, Math.max(1, stock)) : row.qty + 1;
      return { ...row, qty: next };
    });
    set({ cart });
    saveJson(CART_KEY, cart);
    sound.click();
  },

  decQty(id) {
    const cart = get()
      .cart.map((row) => (String(row.id) === String(id) ? { ...row, qty: row.qty - 1 } : row))
      .filter((row) => row.qty > 0);
    set({ cart });
    saveJson(CART_KEY, cart);
    sound.removeItem();
  },

  removeFromCart(id) {
    const cart = get().cart.filter((row) => String(row.id) !== String(id));
    set({ cart });
    saveJson(CART_KEY, cart);
    sound.removeItem();
  },

  removeLast() {
    const cart = get().cart.map((row) => ({ ...row }));
    if (!cart.length) return;
    const last = cart[cart.length - 1];
    last.qty -= 1;
    const next = cart.filter((row) => row.qty > 0);
    set({ cart: next });
    saveJson(CART_KEY, next);
    sound.removeItem();
    get().notify(`Olib tashlandi: ${get().productById(last.id)?.nom || 'mahsulot'}`);
  },

  clearCart() {
    set({ cart: [] });
    saveJson(CART_KEY, []);
  },

  setHovered(id, screen) {
    const state = get();
    if (state.hoveredId === id) {
      if (!id) return;
      const prev = state.hoverScreen;
      if (prev && screen && Math.abs(prev.x - screen.x) < 6 && Math.abs(prev.y - screen.y) < 6) {
        return;
      }
    }
    set({ hoveredId: id, hoverScreen: id ? screen : null });
  },

  openCart() {
    lockPointer(false);
    set({ cartOpen: true, hoveredId: null, hoverScreen: null });
  },
  closeCart() {
    set({ cartOpen: false });
  },
  openSearch() {
    lockPointer(false);
    set({ searchOpen: true, hoveredId: null, hoverScreen: null });
  },
  closeSearch() {
    set({ searchOpen: false });
  },
  openSettings() {
    lockPointer(false);
    set({ settingsOpen: true, hoveredId: null, hoverScreen: null });
  },
  closeSettings() {
    set({ settingsOpen: false });
  },

  goToProduct(id) {
    const product = get().productById(id);
    if (!product) return;
    set({ routeTarget: id, searchOpen: false });
    get().notify(`Yo‘l ko‘rsatildi: ${product.nom}`);
  },
  clearRoute() {
    set({ routeTarget: null });
  },

  teleportToKassa() {
    playerState.x = 0;
    playerState.z = 20.6;
    playerState.yaw = 0;
    playerState.pitch = -0.04;
    set({ cartOpen: false, routeTarget: null });
    get().notify('Kassa oldiga olib kelindi');
  },

  setNearKassa(value) {
    if (get().nearKassa !== value) set({ nearKassa: value });
  },

  openKassa() {
    const { cart, products } = get();
    if (!cart.length) {
      get().notify('Savat bo‘sh — avval mahsulot tanlang');
      return;
    }
    const items = cart
      .map((row) => {
        const product = products.find((p) => String(p.id) === String(row.id));
        if (!product) return null;
        return {
          id: product.id,
          nom: product.nom,
          narx: Number(product.narx) || 0,
          qty: row.qty,
          birlik: product.birlik || '',
          rang: product.rang || '#E30613',
          rasm: product.rasm || '',
        };
      })
      .filter(Boolean);
    if (!items.length) {
      get().notify('Savatdagi mahsulotlar topilmadi');
      return;
    }
    lockPointer(false);
    sound.cashierSay('Salom!');
    sound.belt(true);
    set({
      kassaOpen: true,
      cartOpen: false,
      searchOpen: false,
      settingsOpen: false,
      hoveredId: null,
      hoverScreen: null,
      order: null,
      scan: {
        items,
        step: 0,
        totalQty: items.reduce((sum, item) => sum + item.qty, 0),
        stage: 'scanning',
        thanked: false,
        pendingPayment: null,
      },
    });
  },

  closeKassa() {
    const scan = get().scan;
    if (scan?.stage === 'thanks') return;
    sound.belt(false);
    set({ kassaOpen: false, scan: null });
  },

  scanTick() {
    const scan = get().scan;
    if (!scan || scan.stage !== 'scanning') return;
    const step = Math.min(scan.items.length, scan.step + 1);
    set({
      scan: { ...scan, step, stage: step >= scan.items.length ? 'payment' : 'scanning' },
    });
    sound.beep();
  },

  async createOrder(tolov, extra = {}) {
    const scan = get().scan;
    if (!scan) return null;
    const payload = {
      items: scan.items.map((item) => ({ id: item.id, qty: item.qty })),
      tolov,
      ...extra,
    };
    try {
      const res = await fetch('/api/store/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.xato || 'Buyurtma saqlanmadi');
      set({ order: data });
      return data;
    } catch (error) {
      // Server javob bermasa ham chek ko'rsatiladi (demo).
      get().notify(error.message);
      const total = scan.items.reduce((sum, item) => sum + item.narx * item.qty, 0);
      const local = {
        raqam: 'TB-DEMO',
        items: scan.items,
        summa: total,
        jami: total,
        tolov,
        tolov_nom:
          { karta: 'Karta', naqd: 'Naqd pul', click: 'Click', payme: 'Payme' }[tolov] || 'Naqd pul',
        ism: extra.ism || 'Mehmon',
        kassir: get().cashier.ism,
        created_at: new Date().toISOString(),
        rejim: extra.rejim || 'demo',
      };
      set({ order: local });
      return local;
    }
  },

  async choosePayment(tolov) {
    const scan = get().scan;
    if (!scan || scan.stage !== 'payment') return;
    set({ scan: { ...scan, stage: 'thanks', thanked: true, pendingPayment: tolov } });
    sound.belt(false);
    sound.drawer();
    sound.thanks();
    if (get().settings.realMode) {
      setTimeout(() => {
        if (get().scan?.stage === 'thanks') set({ kassaOpen: false, realFormOpen: true });
      }, 1200);
      return;
    }
    const order = await get().createOrder(tolov, { rejim: 'demo' });
    if (order) {
      setTimeout(() => {
        if (get().scan?.stage === 'thanks') {
          sound.printer();
          sound.duck(true);
          set({ kassaOpen: false, receiptOpen: true });
        }
      }, 1500);
    }
  },

  async submitRealOrder(form) {
    const scan = get().scan;
    if (!scan) return;
    const order = await get().createOrder(scan.pendingPayment || 'naqd', {
      rejim: 'real',
      ism: form.ism,
      telefon: form.telefon,
      manzil: form.manzil,
    });
    if (order) {
      sound.printer();
      sound.duck(true);
      set({ realFormOpen: false, receiptOpen: true });
      sound.thanks();
    }
  },

  finishReceipt() {
    get().clearCart();
    resetPlayer();
    sound.duck(false);
    set({
      receiptOpen: false,
      kassaOpen: false,
      realFormOpen: false,
      scan: null,
      order: null,
      routeTarget: null,
      phase: 'playing',
    });
    get().notify('Xaridingiz uchun rahmat!');
  },

  closeReceipt() {
    sound.duck(false);
    set({ receiptOpen: false });
  },
}));
