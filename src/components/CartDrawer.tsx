import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, Trash2, ShoppingBag, Send, User, Phone, MapPin } from "lucide-react";
import { useCart, BRANCHES, BRANCH_DISPLAY, getQuantityStep, getUnitLabel, formatPrice } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CartDrawer() {
  const {
    cartItems, isCartOpen, setIsCartOpen,
    updateQuantity, removeFromCart, clearCart,
    customerName, customerPhone,
    setCustomerName, setCustomerPhone,
    selectedBranch, setSelectedBranch,
    currencyMode, toggleCurrencyMode,
    waCheckout, itemCount, totalAmount,
  } = useCart();

  const [sending, setSending] = useState(false);

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    if (!customerPhone.trim()) return;
    setSending(true);
    const url = waCheckout();
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setTimeout(() => setSending(false), 800);
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
            onClick={() => setIsCartOpen(false)}
          />
          <motion.div
            key="drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-0 right-0 bottom-0 w-full sm:w-[420px] z-[61] bg-background shadow-2xl flex flex-col sm:border-l sm:border-border"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0 bg-gradient-to-l from-primary/5 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <ShoppingBag className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold">سلة التسوق</h2>
                  {itemCount > 0 && (
                    <p className="text-[10px] text-muted-foreground">{itemCount} عنصر</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Branch selector */}
            <div className="px-5 py-3 border-b border-border/50 shrink-0 bg-muted/20">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-medium">اختر الفرع</span>
              </div>
              <div className="flex gap-2">
                {BRANCHES.map(branch => (
                  <button
                    key={branch}
                    onClick={() => setSelectedBranch(branch)}
                    className={`flex-1 text-sm font-bold py-2 rounded-xl transition-all duration-200 ${
                      selectedBranch === branch
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                        : "bg-background text-muted-foreground hover:bg-muted border border-border/40"
                    }`}
                  >
                    {BRANCH_DISPLAY[branch]}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="h-20 w-20 rounded-full bg-muted/50 flex items-center justify-center mb-5">
                    <ShoppingBag className="h-8 w-8 text-muted-foreground/30" />
                  </div>
                  <p className="text-lg font-bold text-muted-foreground mb-1">السلة فارغة</p>
                  <p className="text-sm text-muted-foreground/60 mb-6">أضف منتجاتك المفضلة هنا</p>
                  <Button
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setIsCartOpen(false)}
                  >
                    تصفح المنتجات
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {cartItems.map((item) => {
                    const step = getQuantityStep(item.unit);
                    const unitLabel = getUnitLabel(item.unit);
                    return (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="bg-card rounded-xl border border-border/40 shadow-sm overflow-hidden"
                      >
                        <div className="flex items-center gap-3 p-3">
                          <div className="h-14 w-14 rounded-lg overflow-hidden bg-muted flex items-center justify-center shrink-0 border border-border/20">
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-2xl">{item.emoji || "🛒"}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{formatPrice(item.price, currencyMode)} / {unitLabel}</p>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="h-7 w-7 rounded-full flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0 opacity-60 hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between px-3 pb-3">
                          <span className="text-[10px] text-muted-foreground/60">الكمية</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - step)}
                              className="h-7 w-7 rounded-full bg-muted hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-10 text-center text-sm font-bold tabular-nums bg-background rounded-lg py-1 border border-border/30">
                              {item.unit === "kg" ? item.quantity.toFixed(1) : item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + step)}
                              className="h-7 w-7 rounded-full bg-muted hover:bg-primary/10 hover:text-primary flex items-center justify-center transition-colors"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            <span className="text-[10px] text-muted-foreground w-6 text-center">{unitLabel}</span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && selectedBranch && (
              <div className="border-t border-border shrink-0 px-5 py-4 space-y-3 bg-gradient-to-t from-muted/20 to-transparent">
                <div className="space-y-2">
                  <div className="relative">
                    <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <Input
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="الاسم (اختياري)"
                      className="pr-10 h-11 rounded-xl text-sm bg-background"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <Input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="رقم الهاتف *"
                      className="pr-10 h-11 rounded-xl text-sm bg-background"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between bg-primary/5 rounded-xl px-4 py-3 border border-primary/10">
                  <span className="text-sm text-muted-foreground">المجموع</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-black text-primary">{formatPrice(totalAmount, currencyMode)}</span>
                    <button onClick={toggleCurrencyMode}
                      className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                      title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl text-xs h-11 border-destructive/30 text-destructive hover:bg-destructive/10"
                    onClick={clearCart}
                  >
                    <Trash2 className="h-3.5 w-3.5 ml-1" />
                    تفريغ
                  </Button>
                  <Button
                    className="flex-1 rounded-xl h-11 gap-2 font-bold text-sm"
                    disabled={!customerPhone.trim() || sending}
                    onClick={handleCheckout}
                  >
                    {sending ? (
                      <>جاري التجهيز...</>
                    ) : (
                      <><Send className="h-4 w-4" />إرسال الطلب عبر واتساب</>
                    )}
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground/60 text-center">
                  سيتم تحويلك إلى واتساب لتأكيد الطلب
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
