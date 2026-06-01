import React, { createContext, useContext, useState, useEffect } from "react";
import { logger } from "@/lib/logger";

export type BranchId = "الإنشاءات" | "الكورنيش";
export const BRANCHES: BranchId[] = ["الإنشاءات", "الكورنيش"];
export const BRANCH_DISPLAY: Record<BranchId, string> = {
  "الإنشاءات": "فرع الإنشاءات",
  "الكورنيش": "فرع الكورنيش",
};

export interface CartItem {
  id: number;
  name: string;
  nameEn: string;
  price: number;
  imageUrl?: string;
  emoji?: string;
  quantity: number;
  unit: string;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: any, quantity?: number) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  customerName: string;
  customerPhone: string;
  setCustomerName: (name: string) => void;
  setCustomerPhone: (phone: string) => void;
  selectedBranch: BranchId | null;
  setSelectedBranch: (branch: BranchId | null) => void;
  currencyMode: CurrencyMode;
  toggleCurrencyMode: () => void;
  getQuantityStep: (unit: string) => number;
  getUnitLabel: (unit: string) => string;
  waCheckout: () => string | null;
  itemCount: number;
  totalAmount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = "alkhawaja_cart";
const INFO_KEY = "alkhawaja_customer_info";
const BRANCH_KEY = "alkhawaja_branch";
const CURRENCY_KEY = "alkhawaja_currency";

export type CurrencyMode = "old" | "new";

export function getQuantityStep(unit: string): number {
  return unit === "kg" ? 0.5 : 1;
}

export function getUnitLabel(unit: string): string {
  const labels: Record<string, string> = {
    kg: "كغ",
    piece: "حبة",
  };
  return labels[unit] || unit;
}

export function formatPrice(price: number, mode: CurrencyMode): string {
  if (mode === "new") {
    return `${(price / 100).toLocaleString()} ل.س.ج`;
  }
  return `${price.toLocaleString()} ل.س`;
}

function roundQty(qty: number, unit: string): number {
  const step = getQuantityStep(unit);
  return Math.round(qty / step) * step;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedBranch, setSelectedBranchState] = useState<BranchId | null>(null);
  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>("old");
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(STORAGE_KEY);
      if (savedCart) setCartItems(JSON.parse(savedCart));
      const info = localStorage.getItem(INFO_KEY);
      if (info) {
        const parsed = JSON.parse(info);
        setCustomerName(parsed.customerName || "");
        setCustomerPhone(parsed.customerPhone || "");
      }
      const savedBranch = localStorage.getItem(BRANCH_KEY);
      if (savedBranch && BRANCHES.includes(savedBranch as BranchId)) {
        setSelectedBranchState(savedBranch as BranchId);
      }
      const savedCurrency = localStorage.getItem(CURRENCY_KEY);
      if (savedCurrency === "new" || savedCurrency === "old") {
        setCurrencyMode(savedCurrency);
      }
    } catch (e) {
      logger.error("Failed to load from localStorage", { error: e });
    }
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems)); }
    catch (e) { logger.error("Failed to save cart", { error: e }); }
  }, [cartItems]);

  useEffect(() => {
    try { localStorage.setItem(INFO_KEY, JSON.stringify({ customerName, customerPhone })); }
    catch (e) { logger.error("Failed to save customer info", { error: e }); }
  }, [customerName, customerPhone]);

  useEffect(() => {
    if (selectedBranch) {
      try { localStorage.setItem(BRANCH_KEY, selectedBranch); }
      catch (e) { logger.error("Failed to save branch", { error: e }); }
    } else {
      try { localStorage.removeItem(BRANCH_KEY); }
      catch (e) { /* ignore */ }
    }
  }, [selectedBranch]);

  useEffect(() => {
    try { localStorage.setItem(CURRENCY_KEY, currencyMode); }
    catch (e) { logger.error("Failed to save currency mode", { error: e }); }
  }, [currencyMode]);

  const setSelectedBranch = (branch: BranchId | null) => {
    if (branch && branch !== selectedBranch && cartItems.length > 0) {
      const confirmed = window.confirm(
        `تبديل الفرع إلى "${BRANCH_DISPLAY[branch]}" سيفرّغ السلة. هل تريد المتابعة؟`
      );
      if (!confirmed) return;
      setCartItems([]);
    }
    setSelectedBranchState(branch);
    if (branch) logger.info("Branch selected", { branch });
  };

  const toggleCurrencyMode = () => {
    setCurrencyMode(prev => {
      const next: CurrencyMode = prev === "old" ? "new" : "old";
      logger.info("Currency mode toggled", { mode: next });
      return next;
    });
  };

  const addToCart = (product: any, quantity = 1) => {
    const unit = product.unit || "piece";
    const qty = roundQty(quantity, unit);
    setCartItems(prev => {
      const existingIndex = prev.findIndex((item) => item.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = roundQty(updated[existingIndex].quantity + qty, unit);
        updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
        return updated;
      }
      return [...prev, {
        id: product.id,
        name: product.name,
        nameEn: product.nameEn,
        price: product.price,
        imageUrl: product.imageUrl,
        emoji: product.emoji,
        quantity: qty,
        unit,
      }];
    });
    logger.info("Product added to cart", { productId: product.id, quantity: qty });
  };

  const removeFromCart = (id: number) => {
    setCartItems(prev => prev.filter((item) => item.id !== id));
    logger.info("Product removed from cart", { productId: id });
  };

  const updateQuantity = (id: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCartItems(prev => prev.map((item) =>
      item.id === id ? { ...item, quantity: roundQty(quantity, item.unit) } : item
    ));
  };

  const clearCart = () => {
    setCartItems([]);
    logger.info("Cart cleared");
  };

  const waCheckout = () => {
    if (cartItems.length === 0 || !selectedBranch) return null;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const invoiceId = `AK-${dateStr}-${randomSuffix}`;
    const total = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

    const itemsList = cartItems.map((item, i) => {
      const unitLabel = getUnitLabel(item.unit);
      const qtyDisplay = item.unit === "kg" ? item.quantity.toFixed(1) : item.quantity;
      const lineTotal = item.price * item.quantity;
      return `${i + 1}. ${item.name} × ${qtyDisplay} ${unitLabel} = ${formatPrice(lineTotal, currencyMode)}`;
    }).join("\n");

    const message = [
      `🛒 *طلب جديد - مول الخواجة*`,
      `━━━━━━━━━━━━━━━`,
      `📋 رقم الطلب: ${invoiceId}`,
      `📍 الفرع: ${BRANCH_DISPLAY[selectedBranch]}`,
      `👤 الاسم: ${customerName || "غير محدد"}`,
      `📞 الهاتف: ${customerPhone || "غير محدد"}`,
      `📅 التاريخ: ${new Date().toLocaleString("ar-SY", { timeZone: "Asia/Damascus" })}`,
      `━━━━━━━━━━━━━━━`,
      `${itemsList}`,
      `━━━━━━━━━━━━━━━`,
      `💵 *المجموع: ${formatPrice(total, currencyMode)}*`,
      `━━━━━━━━━━━━━━━`,
      `🙏 شكراً لتسوقكم من مول الخواجة`,
    ].join("\n");

    clearCart();
    setCustomerName("");
    setCustomerPhone("");
    setIsCartOpen(false);
    logger.info("WhatsApp checkout triggered", { invoiceId, total, branch: selectedBranch });

    return `https://wa.me/963985160094?text=${encodeURIComponent(message)}`;
  };

  const itemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        customerName,
        customerPhone,
        setCustomerName,
        setCustomerPhone,
        selectedBranch,
        setSelectedBranch,
        currencyMode,
        toggleCurrencyMode,
        getQuantityStep,
        getUnitLabel,
        waCheckout,
        itemCount,
        totalAmount,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
