import { useState, useEffect, useRef, useCallback, createContext, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import {
  ShoppingCart, Phone, MapPin, Menu, X, ArrowDown, Search,
  Sparkles, Tag, Info, Star, Clock, ShieldCheck, Truck,
  ChevronLeft, Moon, Sun, Share2, CheckCheck, Copy,
} from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram } from "react-icons/si";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog";
import { useCart, BRANCHES, BRANCH_DISPLAY, formatPrice, type CartItem } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import AuthButton from "@/components/AuthButton";
import productsData from "@/data/products.json";
import { shuffleArray } from "@/lib/utils";
import { logger } from "@/lib/logger";

gsap.registerPlugin(ScrollTrigger);

/* ─── Toast system ─── */
const ToastCtx = createContext<(msg: string) => void>(() => {});
function useToast() { return useContext(ToastCtx); }

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Array<{ id: number; msg: string }>>([]);
  const show = useCallback((msg: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2400);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="fixed bottom-24 inset-x-0 flex flex-col items-center gap-2 z-[9999] pointer-events-none px-4">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0,  scale: 1   }}
              exit={{   opacity: 0, y: -10, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="flex items-center gap-2.5 bg-foreground text-background dark:bg-gray-900 dark:text-gray-100 text-sm font-semibold px-5 py-3 rounded-2xl shadow-2xl border border-white/10 dark:border-gray-700">
              <CheckCheck className="h-4 w-4 text-green-400 shrink-0" />
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ─── Copy phone button ─── */
function CopyPhone({ number, display }: { number: string; display: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(number).then(() => {
      setCopied(true);
      toast(`تم نسخ الرقم ${display} ✓`);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button onClick={copy}
      className="group flex items-center gap-2 font-bold hover:text-primary transition-colors"
      title="انقر لنسخ الرقم">
      <span dir="ltr">{display}</span>
      <AnimatePresence mode="wait" initial={false}>
        {copied
          ? <motion.span key="check" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><CheckCheck className="h-3.5 w-3.5 text-green-500" /></motion.span>
          : <motion.span key="copy"  initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Copy className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" /></motion.span>
        }
      </AnimatePresence>
    </button>
  );
}

/* ─── Dark mode context ─── */
function useDarkMode() {
  const [dark, setDark] = useState(() =>
    typeof window !== "undefined" && document.documentElement.classList.contains("dark")
  );
  const toggle = useCallback(() => {
    setDark(prev => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);
  return { dark, toggle };
}

/* ─── Scroll progress bar ─── */
function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const scrolled = el.scrollTop / (el.scrollHeight - el.clientHeight);
      setProgress(Math.min(scrolled * 100, 100));
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <div className="fixed top-0 left-0 right-0 h-[3px] z-[9999] bg-border/30">
      <motion.div
        className="h-full bg-gradient-to-r from-primary via-amber-400 to-primary origin-left"
        style={{ scaleX: progress / 100 }}
        initial={false}
        transition={{ duration: 0 }}
      />
    </div>
  );
}

/* ─── Custom cursor ─── */
function CustomCursor() {
  const dotRef   = useRef<HTMLDivElement>(null);
  const ringRef  = useRef<HTMLDivElement>(null);
  const pos      = useRef({ x: 0, y: 0 });
  const ringPos  = useRef({ x: 0, y: 0 });
  const hovering = useRef(false);
  const raf      = useRef<number>(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY };
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${e.clientX - 4}px, ${e.clientY - 4}px)`;
      }
    };
    const onEnter = () => { hovering.current = true; };
    const onLeave = () => { hovering.current = false; };

    window.addEventListener("mousemove", onMove);
    const els = document.querySelectorAll("a,button,[role=button]");
    els.forEach(el => {
      el.addEventListener("mouseenter", onEnter);
      el.addEventListener("mouseleave", onLeave);
    });

    const loop = () => {
      if (ringRef.current) {
        ringPos.current.x += (pos.current.x - ringPos.current.x) * 0.2;
        ringPos.current.y += (pos.current.y - ringPos.current.y) * 0.2;
        const s = hovering.current ? 2.2 : 1;
        ringRef.current.style.transform = `translate(${ringPos.current.x - 20}px, ${ringPos.current.y - 20}px) scale(${s})`;
        ringRef.current.style.opacity = hovering.current ? "0.35" : "0.5";
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", onMove);
      els.forEach(el => {
        el.removeEventListener("mouseenter", onEnter);
        el.removeEventListener("mouseleave", onLeave);
      });
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <>
      <div ref={dotRef}   className="fixed top-0 left-0 w-2 h-2 bg-primary rounded-full pointer-events-none z-[9998] hidden md:block" />
      <div ref={ringRef}  className="fixed top-0 left-0 w-10 h-10 border-2 border-primary rounded-full pointer-events-none z-[9997] hidden md:block" />
    </>
  );
}

/* ─── Count-up hook ─── */
function useCountUp(target: number, duration = 1.8, start = false) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    const obj = { val: 0 };
    const tween = gsap.to(obj, {
      val: target, duration, ease: "power2.out",
      onUpdate: () => setValue(Math.round(obj.val)),
    });
    return () => { tween.kill(); };
  }, [target, duration, start]);
  return value;
}

/* ─── Category styles ─── */
const categoryStyles: Record<string, { bg: string; glow: string }> = {
  "خضار وفواكه": { bg: "from-emerald-50 via-green-50 to-lime-100",    glow: "rgba(16,185,129,0.25)" },
  "منظفات":      { bg: "from-sky-50 via-blue-50 to-cyan-100",         glow: "rgba(14,165,233,0.25)" },
  "مواد غذائية": { bg: "from-amber-50 via-orange-50 to-yellow-100",   glow: "rgba(245,158,11,0.25)" },
  "ألبان":        { bg: "from-blue-50 via-indigo-50 to-slate-100",    glow: "rgba(99,102,241,0.2)"  },
  "مخبوزات":     { bg: "from-yellow-50 via-amber-50 to-orange-100",   glow: "rgba(234,179,8,0.25)"  },
  "مشروبات":     { bg: "from-violet-50 via-purple-50 to-fuchsia-100", glow: "rgba(139,92,246,0.25)" },
};
const fallbackStyle = { bg: "from-primary/5 via-primary/10 to-orange-50", glow: "rgba(255,107,26,0.2)" };

/* ─── GSAP section reveal ─── */
function useSectionReveal(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!ref.current) return;
    const heading = ref.current.querySelector(".gsap-heading");
    const sub     = ref.current.querySelector(".gsap-sub");
    const cards   = ref.current.querySelectorAll(".gsap-card");
    const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 80%", once: true } });
    if (heading) tl.fromTo(heading, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" });
    if (sub)     tl.fromTo(sub,     { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, "-=0.4");
    if (cards.length) tl.fromTo(cards, { opacity: 0, y: 50, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.4)", stagger: 0.09 }, "-=0.2");
    return () => { tl.kill(); };
  }, [ref]);
}

/* ─── Floating particles in hero ─── */
const FOOD_EMOJIS = ["🍅","🥑","🥐","🥛","🍌","🧀","🫒","🍇","🥚","🧴","🌽","🍊","🧅","🫑","🥝"];

function FloatingParticles() {
  const particles = useRef<Array<{ emoji: string; x: number; y: number; size: number; delay: number; dur: number }>>([]);
  if (particles.current.length === 0) {
    particles.current = Array.from({ length: 18 }, (_, i) => ({
      emoji: FOOD_EMOJIS[i % FOOD_EMOJIS.length],
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 1.2 + Math.random() * 1.4,
      delay: Math.random() * 5,
      dur: 6 + Math.random() * 8,
    }));
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
      {particles.current.map((p, i) => (
        <motion.div
          key={i}
          className="absolute select-none"
          style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: `${p.size}rem`, opacity: 0.12 }}
          animate={{ y: [0, -30, 10, -20, 0], x: [0, 15, -10, 5, 0], rotate: [0, 15, -10, 5, 0] }}
          transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        >
          {p.emoji}
        </motion.div>
      ))}
    </div>
  );
}

/* ─── Navbar ─── */
function Navbar({ dark, onToggleDark }: { dark: boolean; onToggleDark: () => void }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled]     = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { selectedBranch, setSelectedBranch } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!navRef.current) return;
    gsap.fromTo(navRef.current, { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.2 });
  }, []);

  return (
    <header ref={navRef}
      className={`sticky top-[3px] z-50 w-full transition-all duration-300 ${
        scrolled ? "bg-background/95 backdrop-blur-md shadow-md border-b border-border" : "bg-background/80 backdrop-blur border-b border-border/50"
      }`}>
      <div className="container mx-auto px-4 h-18 flex items-center justify-between py-3">
        <Link href="/" className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full overflow-hidden bg-black flex items-center justify-center border-2 border-primary/20 shadow-md">
            <img src="/logo.jpg" alt="Al-Khawaja" className="h-full w-full object-cover" />
          </div>
          <div className="hidden sm:block">
            <span className="text-lg font-extrabold text-foreground leading-none block">مول الخواجة</span>
            <span className="text-[10px] text-muted-foreground tracking-widest uppercase">Al-Khawaja Market</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8 font-medium">
              {[["#offers","عروضنا"],["#products","منتجاتنا"],["#contact","تواصل معنا"]].map(([href,label]) => (
            <a key={href} href={href} className="relative text-foreground/70 hover:text-primary transition-colors group text-sm">
              {label}
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary rounded-full group-hover:w-full transition-all duration-300" />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <AuthButton />
          {/* Branch toggle */}
          {selectedBranch && (
            <button
              onClick={() => setSelectedBranch(selectedBranch === "الإنشاءات" ? "الكورنيش" : "الإنشاءات")}
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold bg-primary/10 text-primary border border-primary/20 rounded-full px-3 py-1.5 hover:bg-primary/20 transition-all duration-200"
              title="تبديل الفرع"
            >
              <MapPin className="h-3 w-3 shrink-0" />
              <span>{BRANCH_DISPLAY[selectedBranch]}</span>
              <span className="text-[9px] text-primary/50 mr-1 font-normal">← تبديل</span>
            </button>
          )}
          {/* Dark mode toggle */}
          <button onClick={onToggleDark} title="تغيير المظهر"
            className="h-9 w-9 rounded-full flex items-center justify-center border border-border bg-muted/50 hover:bg-muted text-foreground/70 hover:text-primary transition-all duration-200">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={dark ? "sun" : "moon"}
                initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}>
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
          </button>

          <a href="https://wa.me/963985160094" target="_blank" rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 text-sm font-semibold bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white px-4 py-2 rounded-full transition-all duration-200 border border-[#25D366]/30">
            <SiWhatsapp className="h-4 w-4" /><span>واتساب</span>
          </a>

          <Button className="rounded-full shadow-lg hover:shadow-primary/30 transition-all duration-300 gap-1.5 text-sm px-5" asChild>
            <a href="#offers"><Sparkles className="h-4 w-4" />تسوق الآن</a>
          </Button>

          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-background border-b border-border overflow-hidden">
        <div className="flex flex-col px-4 py-4 space-y-3">
              {[["#offers","عروضنا"],["#products","منتجاتنا"],["#contact","تواصل معنا"]].map(([href,label]) => (
                <a key={href} href={href} onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-between text-foreground/80 hover:text-primary p-2 rounded-lg hover:bg-primary/5 transition-colors">
                  <span>{label}</span><ChevronLeft className="h-4 w-4 opacity-40" />
                </a>
              ))}
              {selectedBranch && (
                <button
                  onClick={() => { setSelectedBranch(selectedBranch === "الإنشاءات" ? "الكورنيش" : "الإنشاءات"); setIsMenuOpen(false); }}
                  className="flex items-center justify-between w-full text-foreground/80 hover:text-primary p-2 rounded-lg hover:bg-primary/5 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    {BRANCH_DISPLAY[selectedBranch]}
                  </span>
                  <span className="text-xs text-primary">تبديل</span>
                </button>
              )}
              <a href="https://wa.me/963985160094" target="_blank" rel="noreferrer"
                className="flex items-center gap-2 bg-[#25D366]/10 text-[#25D366] p-3 rounded-xl font-semibold">
                <SiWhatsapp className="h-4 w-4" />0985160094
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ─── Hero ─── */
function Hero() {
  const logoRef     = useRef<HTMLDivElement>(null);
  const titleRef    = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaRef      = useRef<HTMLDivElement>(null);
  const statsRef    = useRef<HTMLDivElement>(null);
  const blob1Ref    = useRef<HTMLDivElement>(null);
  const blob2Ref    = useRef<HTMLDivElement>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  // Count-up values
  const branches  = useCountUp(2,   1.2, statsVisible);
  const products  = useCountUp(20,  1.5, statsVisible);
  const quality   = useCountUp(100, 1.8, statsVisible);

  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.3 });
    if (blob1Ref.current) gsap.to(blob1Ref.current, { x: 30, y: -20, duration: 4, ease: "sine.inOut", repeat: -1, yoyo: true });
    if (blob2Ref.current) gsap.to(blob2Ref.current, { x: -25, y: 25, duration: 5, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1 });
    if (logoRef.current)     tl.fromTo(logoRef.current,     { opacity: 0, scale: 0.5, rotation: -10 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: "back.out(1.7)" });
    if (titleRef.current)    tl.fromTo(titleRef.current,    { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "-=0.3");
    if (subtitleRef.current) tl.fromTo(subtitleRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, "-=0.4");
    if (statsRef.current)    tl.fromTo(statsRef.current,    { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, "-=0.3");
    if (ctaRef.current)      tl.fromTo(ctaRef.current,      { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(1.4)" }, "-=0.2");
    if (logoRef.current)     gsap.to(logoRef.current, { y: -8, duration: 2.5, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1.5 });

    // Trigger count-up when stats enter view
    const observer = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStatsVisible(true); observer.disconnect(); } }, { threshold: 0.3 });
    if (statsRef.current) observer.observe(statsRef.current);
    return () => { tl.kill(); observer.disconnect(); };
  }, []);

  const stats = [
    { value: `${branches}+`,  label: "فرع في حمص",        icon: <MapPin className="h-5 w-5" /> },
    { value: `${products}+`,  label: "نوع منتج",           icon: <ShoppingCart className="h-5 w-5" /> },
    { value: `${quality}٪`,   label: "منتجات أصلية",       icon: <Star className="h-5 w-5" /> },
    { value: "فوري",           label: "طلب عبر واتساب",     icon: <SiWhatsapp className="h-5 w-5" /> },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-secondary/10 pt-16 pb-24">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
      <div ref={blob1Ref} className="absolute top-1/4 -left-32 w-96 h-96 bg-primary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-40 pointer-events-none" />
      <div ref={blob2Ref} className="absolute top-1/3 -right-32 w-96 h-96 bg-amber-300/20 rounded-full mix-blend-multiply filter blur-3xl opacity-40 pointer-events-none" />
      <FloatingParticles />

      <div className="container mx-auto px-4 relative z-10 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary text-sm font-semibold px-4 py-1.5 rounded-full mb-8">
            <ShieldCheck className="h-4 w-4" />
            منذ سنوات نخدم أهل حمص بأفضل المنتجات
          </div>

          <div ref={logoRef} className="mx-auto w-36 h-36 md:w-44 md:h-44 rounded-full overflow-hidden bg-black shadow-2xl mb-8 border-4 border-background ring-4 ring-primary/30" style={{ opacity: 0 }}>
            <img src="/logo.jpg" alt="Al-Khawaja Market Logo" className="w-full h-full object-cover" />
          </div>

          <h1 ref={titleRef} className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground mb-4" style={{ opacity: 0 }}>
            مول الخواجة
            <span className="block text-2xl md:text-3xl font-medium text-muted-foreground mt-3 tracking-widest">AL-KHAWAJA MARKET</span>
          </h1>

          <p ref={subtitleRef} className="text-lg md:text-xl text-muted-foreground mb-10 leading-relaxed max-w-2xl mx-auto" style={{ opacity: 0 }}>
            وجهتكم الأولى للتسوق في حمص — تشكيلة واسعة من المنتجات الطازجة والمواد الغذائية بأفضل الأسعار
          </p>

          {/* Count-up stats */}
          <div ref={statsRef} className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-2xl mx-auto mb-10" style={{ opacity: 0 }}>
            {stats.map((s, i) => (
              <motion.div key={i}
                whileHover={{ scale: 1.06, y: -3 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="bg-background/70 backdrop-blur-sm border border-border/60 rounded-2xl p-4 flex flex-col items-center gap-1 shadow-sm hover:shadow-primary/20 hover:border-primary/40 transition-shadow duration-200 cursor-default">
                <div className="text-primary mb-1">{s.icon}</div>
                <span className="text-2xl font-black text-foreground tabular-nums">{s.value}</span>
                <span className="text-xs text-muted-foreground">{s.label}</span>
              </motion.div>
            ))}
          </div>

          <div ref={ctaRef} className="flex items-center justify-center gap-4 flex-wrap" style={{ opacity: 0 }}>
            <Button size="lg" className="rounded-full text-base px-8 py-6 shadow-xl hover:shadow-primary/40 transition-all duration-300 gap-2" asChild>
              <a href="#offers" className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />تصفح العروض
              </a>
            </Button>
            <Button size="lg" variant="outline" className="rounded-full text-base px-8 py-6 gap-2 border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366] hover:text-white transition-all duration-300" asChild>
              <a href="https://wa.me/963985160094" target="_blank" rel="noreferrer">
                <SiWhatsapp className="h-5 w-5" />اطلب عبر واتساب
              </a>
            </Button>
          </div>

          <div className="mt-10 flex justify-center">
            <a href="#ticker" className="text-muted-foreground/50 hover:text-primary transition-colors animate-bounce">
              <ArrowDown className="h-6 w-6" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Marquee Ticker ─── */
const tickerItems = [
  "🍅 طماطم طازجة يومياً","🥐 خبز ومخبوزات طازجة","🧴 ديتول وسوبر باين بأسعار منافسة",
  "🫒 زيت زيتون بكر أصلي","🥛 منتجات ألبان طازجة","🍌 موز وفواكه موسمية",
  "💜 عطور فرنسية وإيطالية وإماراتية","🎁 عروض حصرية على منتجات مختارة","📞 اطلب الآن على 0985160094",
  "📍 فرعان في حمص — الإنشاءات والكورنيش",
];

function MarqueeTicker() {
  const items = [...tickerItems, ...tickerItems];
  return (
    <div id="ticker" className="bg-primary text-white py-3 overflow-hidden border-y border-primary/20">
      <div className="flex whitespace-nowrap" style={{ animation: "ticker 35s linear infinite" }}>
        {items.map((item, i) => (
          <span key={i} className="inline-flex items-center mx-8 text-sm font-medium shrink-0">
            {item}<span className="mx-8 opacity-40 text-lg">•</span>
          </span>
        ))}
      </div>
      <style>{`@keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </div>
  );
}

/* ─── Product Detail Modal ─── */
function ProductModal({ product, open, onClose }: { product: typeof productsData[0] | null; open: boolean; onClose: () => void }) {
  if (!product) return null;
  const { currencyMode, toggleCurrencyMode } = useCart();
  const waText = encodeURIComponent(`مرحباً، أريد الاستفسار عن: ${product.name}\nالسعر: ${formatPrice(product.price, currencyMode)}`);
  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-border/50" dir="rtl">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute top-3 right-3 h-10 w-10 rounded-full overflow-hidden bg-black/70 border-2 border-white/40 shadow-lg">
            <img src="/logo.jpg" alt="Al-Khawaja" className="h-full w-full object-cover" />
          </div>
          {product.isOffer && (
            <div className="absolute top-3 left-3 bg-destructive text-white text-sm font-black px-3 py-1 rounded-full shadow-lg">عرض خاص 🔥</div>
          )}
          <Badge className="absolute bottom-3 right-3 bg-white/90 text-foreground text-xs backdrop-blur-sm">{product.category}</Badge>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-extrabold text-foreground mb-0.5">{product.name}</h2>
            <p className="text-sm text-muted-foreground">{product.nameEn}</p>
          </div>
          <p className="text-sm text-foreground/80 leading-relaxed border-r-2 border-primary/50 pr-3">{product.description}</p>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-full px-3 py-1">
              <Tag className="h-3 w-3" /><span>{product.category}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted rounded-full px-3 py-1">
              <Info className="h-3 w-3" /><span>{product.categoryEn}</span>
            </div>
          </div>
          <div className="bg-muted/50 rounded-xl p-4">
            {product.isOffer && product.originalPrice ? (
              <div className="flex items-center gap-4">
                <div><p className="text-xs text-muted-foreground mb-0.5">السعر الأصلي</p><span className="text-lg font-bold text-muted-foreground line-through">{formatPrice(product.originalPrice, currencyMode)}</span></div>
                <div>
                  <p className="text-xs text-destructive font-bold mb-0.5">سعر العرض</p>
                  <div className="flex items-center gap-1.5">
                    <span className="text-3xl font-black text-destructive">{formatPrice(product.price, currencyMode)}</span>
                    <button onClick={() => toggleCurrencyMode()}
                      className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                      title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                  </div>
                </div>
                <div className="mr-auto bg-destructive/10 text-destructive text-xs font-bold px-2 py-1 rounded-lg">وفّر {formatPrice(product.originalPrice - product.price, currencyMode)}</div>
              </div>
            ) : (
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">السعر</p>
                <div className="flex items-center gap-1.5">
                  <span className="text-3xl font-black text-primary">{formatPrice(product.price, currencyMode)}</span>
                  <button onClick={() => toggleCurrencyMode()}
                    className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                    title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                </div>
              </div>
            )}
          </div>
          <Button className="w-full rounded-xl text-base font-bold h-12 gap-2" asChild>
            <a href={`https://wa.me/963985160094?text=${waText}`} target="_blank" rel="noreferrer">
              <SiWhatsapp className="h-5 w-5" />اطلب هذا المنتج عبر واتساب
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Share button for product card ─── */
function ShareButton({ product }: { product: typeof productsData[0] }) {
  const toast  = useToast();
  const [done, setDone] = useState(false);
  const { currencyMode } = useCart();
  const share  = (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `🛒 مول الخواجة\n\n${product.name}\n💰 السعر: ${formatPrice(product.price, currencyMode)}\n\nاطلب مباشرة:\nhttps://wa.me/963985160094`;
    navigator.clipboard.writeText(text).then(() => {
      setDone(true);
      toast(`تم نسخ معلومات "${product.name}" ✓`);
      setTimeout(() => setDone(false), 2000);
    });
  };
  return (
    <motion.button
      onClick={share}
      whileTap={{ scale: 0.85 }}
      title="مشاركة / نسخ"
      className="h-10 w-10 rounded-full bg-muted flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-all duration-300 shadow-sm relative overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {done
          ? <motion.span key="check" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
              <CheckCheck className="h-4 w-4 text-green-500" />
            </motion.span>
          : <motion.span key="share" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
              <Share2 className="h-4 w-4" />
            </motion.span>
        }
      </AnimatePresence>
    </motion.button>
  );
}

/* ─── 3D Tilt Product Card ─── */
function ProductCard({ product, onSelect }: { product: typeof productsData[0]; onSelect: (p: typeof productsData[0]) => void }) {
  const { addToCart, setIsCartOpen, currencyMode, toggleCurrencyMode } = useCart();
  const [imgError, setImgError] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const style = categoryStyles[product.category] ?? fallbackStyle;

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width  - 0.5;
    const y = (e.clientY - rect.top)  / rect.height - 0.5;
    el.style.transform = `perspective(600px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.03)`;
    el.style.boxShadow = `${-x * 12}px ${y * 12}px 40px rgba(0,0,0,0.15)`;
  }, []);

  const onMouseLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(600px) rotateY(0deg) rotateX(0deg) scale(1)";
    el.style.boxShadow = "";
    el.style.transition = "transform 0.4s ease, box-shadow 0.4s ease";
    setTimeout(() => { if (el) el.style.transition = ""; }, 400);
  }, []);

  return (
    <div className="gsap-card h-full">
      <div ref={cardRef} className="h-full rounded-xl overflow-hidden border border-border/40 bg-card transition-shadow duration-300 cursor-pointer" style={{ willChange: "transform" }}
        onMouseMove={onMouseMove} onMouseLeave={onMouseLeave}>
        <div
          className={`relative aspect-square overflow-hidden ${imgError ? `bg-gradient-to-br ${style.bg} flex items-center justify-center` : "bg-muted"}`}
          onClick={() => onSelect(product)}
        >
          {!imgError ? (
            <img src={product.imageUrl} alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
              onError={() => setImgError(true)} />
          ) : (
            <>
              <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(circle at 50% 60%, ${style.glow} 0%, transparent 70%)` }} />
              <span className="text-[5rem] leading-none relative z-10 select-none" style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.15))" }}>{product.emoji}</span>
            </>
          )}
          {product.isOffer && (
            <Badge className="absolute top-3 right-3 bg-destructive text-white font-bold shadow-lg text-xs z-10">عرض خاص</Badge>
          )}
          <Badge variant="secondary" className="absolute bottom-3 left-3 bg-white/85 backdrop-blur-sm text-foreground text-xs z-10 shadow-sm">{product.category}</Badge>
          <div className="absolute bottom-3 right-3 h-8 w-8 rounded-full overflow-hidden bg-black/75 border border-white/30 shadow-md z-10 opacity-0 hover:opacity-100 group-hover:opacity-100 transition-opacity duration-300">
            <img src="/logo.jpg" alt="" className="h-full w-full object-cover" />
          </div>
        </div>
        <div className="p-5 flex flex-col flex-grow">
          <div className="flex-grow">
            <h3 className="font-bold text-lg mb-1 line-clamp-1">{product.name}</h3>
            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{product.description}</p>
          </div>
          <div className="flex items-end justify-between mt-auto gap-2">
            <div className="flex-grow">
              {product.isOffer && product.originalPrice ? (
                <div className="flex flex-col">
                  <span className="text-sm text-muted-foreground line-through">{formatPrice(product.originalPrice, currencyMode)}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-black text-destructive">{formatPrice(product.price, currencyMode)}</span>
                    <button onClick={(e) => { e.stopPropagation(); toggleCurrencyMode(); }}
                      className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                      title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-bold text-primary">{formatPrice(product.price, currencyMode)}</span>
                  <button onClick={(e) => { e.stopPropagation(); toggleCurrencyMode(); }}
                    className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                    title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <ShareButton product={product} />
              <button
                className="h-10 w-10 rounded-full bg-muted flex items-center justify-center hover:bg-primary hover:text-white transition-all duration-300 shadow-sm"
                onClick={(e) => { e.stopPropagation(); addToCart(product); setIsCartOpen(true); }}
                title="أضف إلى السلة">
                <ShoppingCart className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Compact product card for horizontal rows ─── */
function CompactProductCard({ product, onSelect }: { product: typeof productsData[0]; onSelect: (p: typeof productsData[0]) => void }) {
  const { addToCart, setIsCartOpen, currencyMode, toggleCurrencyMode } = useCart();
  const [imgError, setImgError] = useState(false);
  const style = categoryStyles[product.category] ?? fallbackStyle;

  return (
    <div
      className="min-w-[140px] w-[140px] snap-start rounded-xl overflow-hidden border border-border/40 bg-card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer shrink-0"
      onClick={() => onSelect(product)}
    >
      <div className={`relative aspect-square overflow-hidden ${imgError ? `bg-gradient-to-br ${style.bg} flex items-center justify-center` : "bg-muted"}`}>
        {!imgError ? (
          <img src={product.imageUrl} alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            onError={() => setImgError(true)} />
        ) : (
          <span className="text-[3rem] leading-none select-none" style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.15))" }}>{product.emoji}</span>
        )}
        {product.isOffer && (
          <Badge className="absolute top-1.5 right-1.5 bg-destructive text-white font-bold shadow-lg text-[10px] z-10 px-1.5 py-0.5">عرض</Badge>
        )}
      </div>
      <div className="p-2.5">
        <h4 className="font-bold text-xs mb-1 line-clamp-1">{product.name}</h4>
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            {product.isOffer && product.originalPrice ? (
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-muted-foreground line-through">{formatPrice(product.originalPrice, currencyMode)}</span>
                <span className="text-xs font-black text-destructive">{formatPrice(product.price, currencyMode)}</span>
              </div>
            ) : (
              <span className="text-xs font-bold text-primary truncate">{formatPrice(product.price, currencyMode)}</span>
            )}
            <button onClick={(e) => { e.stopPropagation(); toggleCurrencyMode(); }}
              className="text-[8px] font-bold tracking-wider text-muted-foreground/40 hover:text-primary transition-all border border-border/20 rounded-full px-1 py-[0.5px] shrink-0"
              title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
          </div>
          <button
            className="h-7 w-7 rounded-full bg-muted flex items-center justify-center hover:bg-primary hover:text-white transition-all duration-200 shrink-0"
            onClick={(e) => { e.stopPropagation(); addToCart(product); setIsCartOpen(true); }}
            title="أضف إلى السلة">
            <ShoppingCart className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Products Section ─── */
function ProductsSection() {
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [searchQuery, setSearchQuery]       = useState("");
  const [selectedProduct, setSelectedProduct] = useState<typeof productsData[0] | null>(null);
  const [shuffledCategoryMap, setShuffledCategoryMap] = useState<Record<string, typeof productsData>>({});
  const sectionRef = useRef<HTMLElement>(null);
  const gridAnchorRef = useRef<HTMLDivElement>(null);
  useSectionReveal(sectionRef);

  const scrollToGrid = useCallback(() => {
    gridAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleViewAll = useCallback((category: string) => {
    setActiveCategory(category);
    setTimeout(() => scrollToGrid(), 120);
  }, [scrollToGrid]);

  const categories = ["الكل", ...Array.from(new Set(productsData.map(p => p.category)))];

  useEffect(() => {
    const cats = Array.from(new Set(productsData.map(p => p.category)));
    const map: Record<string, typeof productsData> = {};
    cats.forEach(cat => {
      map[cat] = shuffleArray(productsData.filter(p => p.category === cat));
    });
    setShuffledCategoryMap(map);
    logger.info("Products shuffled for horizontal rows");
  }, []);

  const filteredProducts = productsData.filter(p => {
    const matchesCat    = activeCategory === "الكل" || p.category === activeCategory;
    const q             = searchQuery.trim().toLowerCase();
    const matchesSearch = q === "" || p.name.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <section ref={sectionRef} id="products" className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <span className="inline-block text-xs font-bold tracking-widest text-primary uppercase bg-primary/10 px-4 py-1.5 rounded-full mb-4">تشكيلتنا الكاملة</span>
          <h2 className="gsap-heading text-3xl md:text-4xl font-bold mb-4 opacity-0 relative inline-block">
            منتجاتنا
            <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-60" />
          </h2>
          <p className="gsap-sub text-muted-foreground text-lg max-w-2xl mx-auto opacity-0">
            اكتشف تشكيلتنا الواسعة — اضغط على أي منتج لتفاصيل أكثر، وحرك الماوس فوق البطاقة لتشعر بالـ 3D
          </p>
        </div>

        <div className="max-w-xl mx-auto mb-10">
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="ابحث عن منتج..."
              className="w-full pr-12 pl-4 py-3.5 rounded-full border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-200 shadow-sm text-right" />
            <AnimatePresence>
              {searchQuery && (
                <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => setSearchQuery("")}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  <X className="h-4 w-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {categories.map(cat => (
            <Button key={cat} variant={activeCategory === cat ? "default" : "outline"}
              onClick={() => setActiveCategory(cat)}
              className="rounded-full transition-all duration-200 text-sm">
              {cat}
            </Button>
          ))}
        </div>

        {/* ─── Horizontal category rows ─── */}
        {Object.keys(shuffledCategoryMap).length > 0 && !searchQuery && (
          <div className="mb-14 space-y-8">
            {Object.entries(shuffledCategoryMap).map(([category, products]) => (
              <div key={category}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                    <span className="h-1 w-4 rounded-full bg-primary inline-block" />
                    {category}
                  </h3>
                  <Button variant="ghost" size="sm" className="text-xs rounded-full h-7 px-3 hover:text-primary"
                    onClick={() => handleViewAll(category)}>
                    عرض الكل
                  </Button>
                </div>
                <div className="relative">
                  <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide" style={{ scrollbarWidth: "none" }}>
                    {products.map(product => (
                      <CompactProductCard key={product.id} product={product} onSelect={setSelectedProduct} />
                    ))}
                    <button
                      onClick={() => handleViewAll(category)}
                      className="min-w-[130px] w-[130px] shrink-0 flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border/60 hover:border-primary/40 hover:bg-primary/5 transition-all duration-200 cursor-pointer group"
                    >
                      <span className="text-lg font-extrabold text-muted-foreground/60 group-hover:text-primary transition-colors">+{products.length}</span>
                      <span className="text-[11px] font-bold text-muted-foreground/50 group-hover:text-primary/70 transition-colors">عرض الكل ←</span>
                    </button>
                  </div>
                  <div className="absolute left-0 top-0 bottom-2 w-6 bg-gradient-to-r from-background to-transparent pointer-events-none" />
                  <div className="absolute right-0 top-0 bottom-2 w-6 bg-gradient-to-l from-background to-transparent pointer-events-none" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── Anchor for "عرض الكل" scroll ─── */}
        <div ref={gridAnchorRef} />

        {!searchQuery && activeCategory === "الكل" && Object.keys(shuffledCategoryMap).length > 0 && (
          <div className="relative mb-10">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/40" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-background px-4 text-[11px] font-bold tracking-widest text-muted-foreground/40 uppercase">
                جميع المنتجات
              </span>
            </div>
          </div>
        )}

        <AnimatePresence>
          {(searchQuery || activeCategory !== "الكل") && (
            <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="text-center text-sm text-muted-foreground mb-6">
              {filteredProducts.length === 0 ? "لا توجد نتائج مطابقة" : `${filteredProducts.length} منتج`}
            </motion.p>
          )}
        </AnimatePresence>

        {filteredProducts.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 text-muted-foreground">
            <Search className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-xl font-medium">لا توجد منتجات مطابقة</p>
            <p className="text-sm mt-2">جرب كلمة مختلفة أو اختر فئة أخرى</p>
          </motion.div>
        )}
      </div>
      <ProductModal product={selectedProduct} open={selectedProduct !== null} onClose={() => setSelectedProduct(null)} />
    </section>
  );
}

/* ─── Features Strip ─── */
function FeaturesStrip() {
  const features = [
    { icon: <ShieldCheck className="h-6 w-6" />, title: "منتجات أصلية ١٠٠٪",  desc: "نضمن جودة وأصالة كل منتج" },
    { icon: <Clock className="h-6 w-6" />,       title: "مفتوح يومياً",        desc: "من الصباح حتى المساء" },
    { icon: <Truck className="h-6 w-6" />,       title: "توصيل سريع",          desc: "للطلبات الكبيرة في حمص" },
    { icon: <Star className="h-6 w-6" />,        title: "أسعار منافسة",        desc: "أفضل الأسعار مقارنةً بالسوق" },
  ];
  return (
    <div className="bg-muted/40 border-y border-border/50 py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4, scale: 1.03 }}
              className="flex flex-col items-center text-center gap-3 p-4 cursor-default">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">{f.icon}</div>
              <h4 className="font-bold text-sm text-foreground">{f.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Flip Countdown Timer ─── */
const EID_DATE = new Date("2026-06-07T00:00:00");

function useCountdown(target: Date) {
  const calc = () => {
    const diff = Math.max(0, target.getTime() - Date.now());
    return {
      days:    Math.floor(diff / 86400000),
      hours:   Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000)  / 60000),
      seconds: Math.floor((diff % 60000)    / 1000),
    };
  };
  const [time, setTime] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setTime(calc()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

function FlipDigit({ value, max }: { value: number; max: number }) {
  const padded = String(value).padStart(max >= 100 ? 3 : 2, "0");
  return (
    <div className="flex gap-0.5">
      {padded.split("").map((digit, i) => (
        <div key={i} className="relative w-9 h-12 rounded-lg overflow-hidden bg-foreground shadow-md">
          {/* Top half shine */}
          <div className="absolute inset-x-0 top-0 h-1/2 bg-white/[0.07] pointer-events-none z-10 rounded-t-lg" />
          {/* Divider line */}
          <div className="absolute inset-x-0 top-1/2 h-px bg-black/40 z-20" />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={digit}
              initial={{ rotateX: -90, opacity: 0, y: "-50%" }}
              animate={{ rotateX: 0,   opacity: 1, y: "0%"   }}
              exit={{   rotateX:  90,  opacity: 0, y: "50%"  }}
              transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
              style={{ transformOrigin: "center", transformStyle: "preserve-3d" }}
              className="absolute inset-0 flex items-center justify-center text-background font-black text-2xl tabular-nums select-none"
            >
              {digit}
            </motion.div>
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

function FlipClock() {
  const { days, hours, minutes, seconds } = useCountdown(EID_DATE);
  const units = [
    { value: days,    max: 999, label: "يوم"   },
    { value: hours,   max: 24,  label: "ساعة"  },
    { value: minutes, max: 60,  label: "دقيقة" },
    { value: seconds, max: 60,  label: "ثانية" },
  ];
  return (
    <div className="bg-black/80 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
      <p className="text-white/60 text-xs text-center mb-2.5 font-medium tracking-wider">⏳ ينتهي العرض خلال</p>
      <div className="flex items-end justify-center gap-3" dir="ltr">
        {units.map((u, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <FlipDigit value={u.value} max={u.max} />
            <span className="text-white/50 text-[10px] font-medium">{u.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Offers ─── */
interface RealOffer {
  id: string; title: string; subtitle: string; description: string;
  oldPrice: number | null; newPrice: number | null; validUntil: string | null;
  image: string; branches: ("الإنشاءات" | "الكورنيش")[];
}
const realOffers: RealOffer[] = [
  { id:"perfume",   title:"عطور عالمية فرنسية وإيطالية وإماراتية", subtitle:"أنك بتستحق الأفضل",                    description:"جمعنالك أفخم العطور العالمية من شركات فرنسية وإيطالية وإماراتية بأسعار وعروض ما بتتفوت", oldPrice:300000, newPrice:99000, validUntil:"ساري لنهاية عيد الأضحى المبارك", image:"/offers/perfume.png", branches:["الإنشاءات","الكورنيش"] },
  { id:"ramadan",   title:"عروض رمضان",                             subtitle:"سوبر باين • النورس • نيو بارك",        description:"سوبر باين مسحوق 2كغ | النورس سائل جلي 800مل 2 قطعة | نيو بارك جبنة دهن 275غ",            oldPrice:null,   newPrice:null,  validUntil:null,                              image:"/offers/ramadan.png", branches:["الإنشاءات"] },
  { id:"tiptop",    title:"فيليه صدر الدجاج بالسمسم",               subtitle:"من تب توب — 100% دجاج طبيعي",          description:"مقرمش ولذيذ، مع السمسم الغني — متوفر الآن في سنتر الخواجة",                             oldPrice:null,   newPrice:null,  validUntil:null,                              image:"/offers/tiptop.png", branches:["الكورنيش"] },
  { id:"alreef",    title:"الريف سمنة نباتية 1 كغ",                 subtitle:"عروض خاصة حتى نفاد الكمية",            description:"متوفرة في الفرعين",                                                                     oldPrice:29900,  newPrice:299,   validUntil:null,                              image:"/offers/alreef.png", branches:["الإنشاءات","الكورنيش"] },
  { id:"icedfruit", title:"شوكولاتة Iced Fruit",                    subtitle:"متعة الشوكولاتة المنعشة",              description:"قطع فواكه محشوة بكريمات منكهة — Small 250غ | Medium 300غ | Large 600غ",                 oldPrice:null,   newPrice:null,  validUntil:null,                              image:"/offers/icedfruit.png", branches:["الإنشاءات"] },
];

/* ─── Offer → Cart item helper ─── */
function offerToCartItem(offer: RealOffer): CartItem {
  const idx = realOffers.findIndex(o => o.id === offer.id);
  return {
    id: -(1000 + idx),
    name: offer.title,
    nameEn: offer.title,
    price: offer.newPrice ?? offer.oldPrice ?? 0,
    imageUrl: offer.image,
    quantity: 1,
    unit: "piece",
  };
}

function OffersSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionReveal(sectionRef);
  const { selectedBranch, currencyMode, toggleCurrencyMode, addToCart, setIsCartOpen } = useCart();
  const filteredOffers = selectedBranch
    ? realOffers.filter(o => o.branches.includes(selectedBranch))
    : [];
  return (
    <section ref={sectionRef} id="offers" className="py-24 bg-secondary/5 relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(circle,_#000_1px,_transparent_1px)] bg-[size:28px_28px] pointer-events-none" />
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-14">
          <span className="inline-block text-xs font-bold tracking-widest text-destructive uppercase bg-destructive/10 px-4 py-1.5 rounded-full mb-4">عروض حصرية</span>
          <h2 className="gsap-heading text-3xl md:text-4xl font-bold mb-4 opacity-0">عروضنا الحصرية 🔥</h2>
          <p className="gsap-sub text-muted-foreground text-lg opacity-0">لا تفوت أقوى الخصومات والتخفيضات — ساري حتى نفاد الكمية</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredOffers.length > 0 ? filteredOffers.map(offer => (
            <div key={offer.id} className={`gsap-card group ${offer.id === "perfume" ? "sm:col-span-2 lg:col-span-1" : ""}`}>
              <Card className="overflow-hidden border-border/50 shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 h-full flex flex-col">
                {/* Image */}
                <div className="relative overflow-hidden bg-muted aspect-[4/3]">
                  <img src={offer.image!} alt={offer.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute top-3 right-3 h-9 w-9 rounded-full overflow-hidden bg-black/70 border border-white/30 shadow-md">
                    <img src="/logo.jpg" alt="" className="h-full w-full object-cover" />
                  </div>
                  {offer.validUntil && !offer.oldPrice && (
                    <Badge className="absolute top-3 left-3 bg-primary text-white text-xs font-bold px-3 py-1 shadow-sm">{offer.validUntil}</Badge>
                  )}
                  {offer.oldPrice && offer.newPrice && (
                    <div className="absolute top-3 left-3 bg-destructive text-white text-sm font-black px-3 py-1 rounded-full shadow-lg">🔥 عرض خاص</div>
                  )}
                  {/* Countdown lives over the image, bottom half */}
                  {offer.id === "perfume" && (
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <FlipClock />
                    </div>
                  )}
                  {/* For non-perfume cards, title overlay */}
                  {offer.id !== "perfume" && (
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <p className="text-white/80 text-xs font-medium mb-0.5">{offer.subtitle}</p>
                      <h3 className="text-white font-extrabold text-lg leading-tight drop-shadow">{offer.title}</h3>
                    </div>
                  )}
                </div>

                <CardContent className="p-5 flex flex-col flex-grow">
                  {/* Perfume card title inside body so it's below the timer */}
                  {offer.id === "perfume" && (
                    <div className="mb-3">
                      <p className="text-xs text-muted-foreground mb-0.5">{offer.subtitle}</p>
                      <h3 className="font-extrabold text-lg leading-tight">{offer.title}</h3>
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground leading-relaxed flex-grow mb-4">{offer.description}</p>
                  {offer.oldPrice && offer.newPrice && (
                    <div className="flex items-center gap-3 mb-4 bg-muted/50 rounded-xl px-4 py-3">
                      <div>
                        <p className="text-xs text-muted-foreground">السعر الأصلي</p>
                        <div className="flex items-center gap-1.5">
                          <span className="text-base font-bold text-muted-foreground line-through">{formatPrice(offer.oldPrice, currencyMode)}</span>
                          <button onClick={(e) => { e.stopPropagation(); toggleCurrencyMode(); }}
                            className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                            title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                        </div>
                      </div>
                      <div className="border-r border-border h-8 mx-2" />
                      <div>
                        <p className="text-xs text-primary font-bold">السعر الجديد</p>
                        <div className="flex items-center gap-1.5">
                          <span className="text-2xl font-black text-primary">{formatPrice(offer.newPrice, currencyMode)}</span>
                          <button onClick={(e) => { e.stopPropagation(); toggleCurrencyMode(); }}
                            className="text-[10px] font-bold tracking-wider text-muted-foreground/50 hover:text-primary hover:border-primary/30 transition-all shrink-0 border border-border/30 rounded-full px-1.5 py-[1px]"
                            title="تبديل العملة">{currencyMode === "old" ? "ل.س.ج" : "ل.س"}</button>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button className="flex-1 rounded-full gap-2"
                      onClick={() => { addToCart(offerToCartItem(offer)); setIsCartOpen(true); }}>
                      <ShoppingCart className="h-4 w-4" />أضف للسلة
                    </Button>
                    <Button variant="outline" className="rounded-full gap-2 border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366] hover:text-white transition-all shrink-0" asChild>
                      <a href="https://wa.me/963985160094" target="_blank" rel="noreferrer">
                        <SiWhatsapp className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full text-center py-12 text-muted-foreground">
              <p className="text-lg font-medium">لا توجد عروض متاحة في هذا الفرع حالياً</p>
              <p className="text-sm mt-1">تفضّل بزيارة الفرع الآخر للاطلاع على عروضه</p>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ─── Contact ─── */
function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionReveal(sectionRef);
  return (
    <section ref={sectionRef} id="contact" className="py-24 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/3 to-transparent pointer-events-none" />
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block text-xs font-bold tracking-widest text-primary uppercase bg-primary/10 px-4 py-1.5 rounded-full mb-4">تواصل وزيارة</span>
            <h2 className="gsap-heading text-3xl md:text-4xl font-bold mb-4 opacity-0">تواصل معنا</h2>
            <p className="gsap-sub text-muted-foreground text-lg opacity-0">نحن دائماً في خدمتكم — تفضلوا بزيارة فروعنا أو تواصلوا معنا</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 mb-10">
            {[
              { name:"فرع الإنشاءات", address:"شارع فندق السفير", phone:"2160094" },
              { name:"فرع الكورنيش",  address:"سوق الجينز",       phone:"9599" },
            ].map((branch, i) => (
              <div key={i} className="gsap-card">
                <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <CardContent className="p-8">
                    <div className="flex items-start gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                        <MapPin className="text-primary h-7 w-7" />
                      </div>
                      <div className="flex-grow">
                        <h3 className="text-xl font-extrabold mb-1">{branch.name}</h3>
                        <p className="text-muted-foreground mb-4 text-sm">{branch.address} — حمص، سوريا</p>
                        <div className="flex items-center gap-4 flex-wrap">
                          <div className="flex items-center gap-2 text-foreground">
                            <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                            <CopyPhone number={branch.phone} display={branch.phone} />
                          </div>
                          <a href="https://wa.me/963985160094" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm text-[#25D366] font-semibold hover:underline">
                            <SiWhatsapp className="h-4 w-4" />واتساب
                          </a>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
          <div className="gsap-card">
            <div className="bg-muted/40 rounded-2xl p-8 text-center border border-border/50">
              <h3 className="font-bold text-xl mb-2">تابعونا على منصات التواصل</h3>
              <p className="text-muted-foreground text-sm mb-6">كونوا أول من يعلم بعروضنا وجديدنا</p>
              <div className="flex flex-wrap justify-center gap-4">
                <Button size="lg" className="rounded-full bg-[#25D366] hover:bg-[#25D366]/90 text-white gap-2 px-8 shadow-md hover:shadow-lg transition-all" asChild>
                  <a href="https://wa.me/963985160094" target="_blank" rel="noreferrer"><SiWhatsapp className="h-5 w-5" />واتساب: 0985160094</a>
                </Button>
                <Button size="lg" variant="outline" className="rounded-full gap-2 px-8 hover:border-[#1877F2]/60 hover:text-[#1877F2] hover:bg-[#1877F2]/5 transition-all" asChild>
                  <a href="https://www.facebook.com/share/18nj3Lad4P/" target="_blank" rel="noreferrer"><SiFacebook className="h-5 w-5 text-[#1877F2]" />فيسبوك</a>
                </Button>
                <Button size="lg" variant="outline" className="rounded-full gap-2 px-8 hover:border-[#E4405F]/60 hover:text-[#E4405F] hover:bg-[#E4405F]/5 transition-all" asChild>
                  <a href="https://www.instagram.com/alkhawaja.center" target="_blank" rel="noreferrer"><SiInstagram className="h-5 w-5 text-[#E4405F]" />انستغرام</a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ─── */
function Footer() {
  return (
    <footer className="bg-foreground text-background dark:bg-gray-950 dark:text-gray-100 border-t dark:border-gray-800">
      <div className="container mx-auto px-4 pt-16 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 border-b border-border/20 dark:border-gray-800 pb-12 mb-8">
          <div className="md:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-12 w-12 rounded-full overflow-hidden bg-black flex items-center justify-center border border-white/20 shrink-0">
                <img src="/logo.jpg" alt="Al-Khawaja Market Logo" className="h-full w-full object-cover" />
              </div>
              <div>
                <span className="text-xl font-extrabold block">مول الخواجة</span>
                <span className="text-xs text-background/50 dark:text-gray-400 tracking-wider">Al-Khawaja Market</span>
              </div>
            </div>
            <p className="text-background/60 dark:text-gray-400 text-sm leading-relaxed">وجهتكم الأولى للتسوق في حمص — منتجات طازجة وعروض حصرية في فرعين مميزين.</p>
            <div className="flex gap-3 mt-5">
              <a href="https://wa.me/963985160094" className="h-9 w-9 rounded-full bg-white/10 hover:bg-[#25D366] flex items-center justify-center transition-colors"><SiWhatsapp className="h-4 w-4" /></a>
              <a href="https://www.facebook.com/share/18nj3Lad4P/" className="h-9 w-9 rounded-full bg-white/10 hover:bg-[#1877F2] flex items-center justify-center transition-colors"><SiFacebook className="h-4 w-4" /></a>
              <a href="https://www.instagram.com/alkhawaja.center" className="h-9 w-9 rounded-full bg-white/10 hover:bg-[#E4405F] flex items-center justify-center transition-colors"><SiInstagram className="h-4 w-4" /></a>
            </div>
          </div>
          <div>
            <h4 className="font-bold text-background/90 dark:text-gray-200 mb-4 text-sm uppercase tracking-wider">الموقع</h4>
            <ul className="space-y-2.5">
              {[["#products","منتجاتنا"],["#offers","عروضنا الحصرية"],["#contact","تواصل معنا"]].map(([href,label]) => (
                <li key={href}><a href={href} className="text-background/60 dark:text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-2"><ChevronLeft className="h-3 w-3 opacity-50" />{label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-background/90 dark:text-gray-200 mb-4 text-sm uppercase tracking-wider">فرع الإنشاءات</h4>
            <ul className="space-y-2.5 text-sm text-background/60 dark:text-gray-400">
              <li className="flex items-start gap-2"><MapPin className="h-4 w-4 shrink-0 mt-0.5 text-primary" />شارع فندق السفير، حمص</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-primary" /><CopyPhone number="2160094" display="2160094" /></li>
              <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" />يومياً: ٨ص – ١١م</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-background/90 dark:text-gray-200 mb-4 text-sm uppercase tracking-wider">فرع الكورنيش</h4>
            <ul className="space-y-2.5 text-sm text-background/60 dark:text-gray-400">
              <li className="flex items-start gap-2"><MapPin className="h-4 w-4 shrink-0 mt-0.5 text-primary" />سوق الجينز، حمص</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-primary" /><CopyPhone number="9599" display="9599" /></li>
              <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" />يومياً: ٨ص – ١١م</li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-background/40 dark:text-gray-500 text-xs">
          <p>© {new Date().getFullYear()} مول الخواجة — حمص، سوريا. جميع الحقوق محفوظة.</p>
          <p dir="ltr" className="text-background/30 dark:text-gray-600">Al-Khawaja Market — Homs, Syria</p>
        </div>
      </div>
    </footer>
  );
}

/* ─── Floating WhatsApp ─── */
function FloatingWhatsApp() {
  const [visible, setVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), 2000); return () => clearTimeout(t); }, []);
  return (
    <AnimatePresence>
      {visible && (
        <motion.a href="https://wa.me/963985160094" target="_blank" rel="noreferrer"
          initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="fixed bottom-6 left-6 z-50 h-14 w-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-2xl shadow-[#25D366]/40"
          title="تواصل عبر واتساب">
          <SiWhatsapp className="h-7 w-7" />
          <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-25" />
        </motion.a>
      )}
    </AnimatePresence>
  );
}

/* ─── Branch Selector Overlay ─── */
function BranchSelector() {
  const { selectedBranch, setSelectedBranch } = useCart();
  const [visible, setVisible] = useState(!selectedBranch);

  useEffect(() => {
    setVisible(!selectedBranch);
  }, [selectedBranch]);

  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] bg-background flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="max-w-lg w-full text-center">
        <div className="mx-auto w-28 h-28 rounded-full overflow-hidden bg-black shadow-2xl mb-6 border-4 border-background ring-4 ring-primary/30">
          <img src="/logo.jpg" alt="Al-Khawaja Market Logo" className="w-full h-full object-cover" />
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold mb-2">أهلاً بك في مول الخواجة</h2>
        <p className="text-muted-foreground mb-8">اختر الفرع الأقرب إليك لتبدأ التسوق</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BRANCHES.map(branch => (
            <motion.button
              key={branch}
              whileHover={{ scale: 1.03, y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => { setSelectedBranch(branch); setVisible(false); }}
              className="bg-card border-2 border-border hover:border-primary/50 rounded-2xl p-6 text-right transition-colors shadow-md hover:shadow-xl group"
            >
              <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <MapPin className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-extrabold mb-1">{BRANCH_DISPLAY[branch]}</h3>
              <p className="text-sm text-muted-foreground">
                {branch === "الإنشاءات" ? "شارع فندق السفير" : "سوق الجينز"}
              </p>
              <div className="mt-3 text-xs text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                اختر هذا الفرع ←
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Page ─── */
export default function Home() {
  const { dark, toggle } = useDarkMode();
  const { selectedBranch } = useCart();

  return (
    <ToastProvider>
    <div dir="rtl" className="min-h-screen bg-background font-sans overflow-x-hidden selection:bg-primary/30">
      <ScrollProgressBar />
      <CustomCursor />
      <Navbar dark={dark} onToggleDark={toggle} />
      <BranchSelector />
      <main>
        <Hero />
        <MarqueeTicker />
        <FeaturesStrip />
        {selectedBranch && (
          <>
            <OffersSection />
            <ProductsSection />
          </>
        )}
        <ContactSection />
      </main>
      <Footer />
      <FloatingWhatsApp />
      <CartDrawer />
    </div>
    </ToastProvider>
  );
}
