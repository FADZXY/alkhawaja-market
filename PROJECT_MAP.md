# PROJECT_MAP — Al-Khawaja Market

## [TECH_STACK]
- **Frontend Framework:** React (Vite + TypeScript)
- **Styling:** Tailwind CSS v4, Lucide React (icons), React Icons
- **Animation:** GSAP, Framer Motion
- **Routing:** Wouter
- **Data Fetching:** React Query (TanStack Query)

## [SYSTEM_FLOW]
1. **Branch Selection (First Screen):**
   - Visitor lands on home page → sees Hero section + BranchSelector overlay.
   - Must select one of two branches ("الإنشاءات" or "الكورنيش") to proceed.
   - Selection is persisted in localStorage; can be changed via navbar badge.
2. **Guest Shopping:**
   - Once branch is selected, full content is revealed: Offers → Products → Contact.
   - Any user can freely browse products and add to cart.
   - Cart data persisted in localStorage (guest key only).
   - Products have quantity units (kg for produce, piece for packaged) with appropriate step sizes (0.5 for kg, 1 for pieces).
3. **Checkout & WhatsApp Flow:**
   - User opens cart drawer (slide-over sidebar via cart icon in navbar).
   - Branch selector in drawer for convenience.
   - Cart displays items with unit-aware quantity controls.
   - User fills name (optional) and phone (required).
   - "إرسال الطلب عبر واتساب" → compiles order with unique ID (`AK-YYYYMMDD-RRRR`), branch, items with units, total → opens `wa.me/963985160094?text=[message]`.
   - Cart cleared after sending.

## [OFFERS PER BRANCH]
- **فرع الإنشاءات:** perfume, ramadan, alreef, icedfruit
- **فرع الكورنيش:** perfume, tiptop, alreef
- Offers filtered client-side based on selected branch.

## [ARCHITECTURE]
```text
src/
├── main.tsx                      # Main entrypoint
├── App.tsx                       # Navigation routes + CartProvider
├── context/
│   └── CartContext.tsx           # Cart state, branch, units, WhatsApp checkout
├── components/
│   ├── AuthButton.tsx            # Cart icon with item count badge
│   ├── CartDrawer.tsx            # Slide-over drawer: branch selector, items with units, WA submit
│   └── InvoiceModal.tsx          # (deprecated)
├── pages/
│   ├── Home.tsx                  # BranchSelector overlay → Offers → Products → Contact
│   └── not-found.tsx             # 404 page
└── lib/
    ├── logger.ts                 # Async logging utility
    └── utils.ts                  # Shared helpers
```

## [QUANTITY UNITS]
| Category        | Unit    | Step | Display |
|-----------------|---------|------|---------|
| خضار وفواكه     | kg      | 0.5  | 1.0 كغ  |
| منظفات          | piece   | 1    | 1 حبة   |
| مواد غذائية     | kg/piece| 0.5/1| حسب المنتج |
| ألبان           | piece/kg| 1/0.5| حسب المنتج |
| مخبوزات         | piece   | 1    | 1 حبة   |
| مشروبات         | piece   | 1    | 1 حبة   |

## [ORPHANS & PENDING]
- [DONE] `package.json` removed `@clerk/clerk-react` dependency.
- [DONE] `src/lib/logger.ts` async logger.
- [DONE] `src/context/CartContext.tsx` guest cart + branch + units + WhatsApp flow.
- [DONE] `src/components/AuthButton.tsx` cart icon with badge.
- [DONE] `src/components/CartDrawer.tsx` branch selector, unit-aware cart, WhatsApp checkout.
- [DONE] `src/pages/Home.tsx` BranchSelector overlay, offers per branch, reordered sections.
- [DONE] `src/data/products.json` unit field per product.
- [DONE] `src/App.tsx` CartProvider wrapper.

## [FUTURE CONSIDERATIONS]
- Products could be filtered/per-branch in a future update.
- Order history / "reorder" feature from localStorage.
- Multi-language support (English/Arabic toggle).
