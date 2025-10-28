# Design Guidelines: B2B CNPJ Validation Widget

## Design Approach

**Reference-Based: Stripe-Inspired Design System**

Drawing from Stripe's design philosophy of trust, clarity, and delightful micro-interactions. The design prioritizes progressive disclosure, generous spacing, and smooth state transitions that make form completion feel effortless and premium.

---

## Core Design Elements

### Typography Hierarchy

**Font Families:**
- Primary: Inter (Google Fonts) - All UI text, forms, buttons
- Monospace: JetBrains Mono - CNPJ inputs, password display

**Scale:**
- Hero/Page Titles: text-4xl font-bold (36px)
- Section Headers: text-2xl font-semibold (24px)
- Card Titles: text-lg font-semibold (18px)
- Body Text: text-base (16px)
- Labels: text-sm font-medium (14px)
- Helper Text: text-xs (12px)
- Buttons: text-sm font-medium (14px)

---

### Layout System

**Spacing Primitives:**
Core units: **2, 4, 6, 8, 12, 16** (Tailwind scale)

**Container Strategy:**
- Embeddable Widget: max-w-md (448px) - maintains clean, focused form experience
- Dashboard: max-w-7xl (1280px) with responsive grid
- Modal overlays: max-w-lg (512px)

**Grid System:**
- Dashboard: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 for configuration cards
- Gap spacing: gap-6 for cards, gap-4 for form elements

---

## Component Library

### 1. Embeddable Widget Form

**Container:**
- Rounded corners: rounded-2xl
- Padding: p-8
- Shadow: Soft, elevated (shadow-xl)
- Border: Subtle 1px border

**Form Inputs:**
- Height: h-12 (48px touch-friendly)
- Padding: px-4 py-3
- Border radius: rounded-lg
- Font: JetBrains Mono for CNPJ field, Inter for email
- Focus state: Ring effect with 2px outline offset
- Transitions: all properties 200ms ease-in-out

**CNPJ Input Special Treatment:**
- Auto-formatting with mask (XX.XXX.XXX/XXXX-XX)
- Real-time validation indicator (subtle icon on right)
- Monospace font for better number readability

**Primary CTA Button:**
- Height: h-12
- Padding: px-6
- Border radius: rounded-lg
- Font weight: font-medium
- Icon: Shopping cart icon (Heroicons) positioned left with mr-2
- Transition: transform + shadow on hover (150ms)
- Disabled state: Reduced opacity with cursor-not-allowed

**WhatsApp Toggle:**
- Switch component: w-11 h-6 with rounded-full background
- Inner circle: w-5 h-5 with transition transform
- Label positioned left with text-sm

---

### 2. Multi-Step State Transitions

**Loading State:**
- Spinner: Animated rotating circle (Heroicons)
- Text: "Validando CNPJ..." below spinner
- Fade-in animation: 200ms

**Success State (Password Display):**
- Card grows slightly (scale-105) with 300ms ease-out
- Password container: Monospace font, large text-2xl
- Copy button: Appears with slide-up animation (translate-y-2 to 0)
- Success checkmark: Green circle with check icon, fade-in 200ms
- "Fazer login" button: Fades in after password copied (500ms delay)

**Error State:**
- Alert banner: Slides down from top (translate-y-[-100%] to 0)
- Icon: Warning triangle (Heroicons)
- Dismiss button: X icon top-right

---

### 3. Admin Dashboard

**Layout Structure:**
- Sidebar navigation: w-64 fixed left, full height
- Main content area: ml-64 with p-8
- Header: Sticky top with shadow on scroll

**Configuration Cards:**
- Grid layout: 3 columns on desktop, stacks on mobile
- Card padding: p-6
- Border radius: rounded-xl
- Hover effect: Subtle lift (translate-y-[-2px]) with shadow increase

**CNAE Configuration Section:**
- Tag-based interface for adding CNAEs
- Each CNAE tag: Pill shape (rounded-full), removable X icon
- Input field: Inline with "Add CNAE" button
- List scrollable if exceeds 8 items

**Embed Code Display:**
- Code block: Monospace font, p-4, rounded-lg
- Background: Subtle contrast
- Copy button: Top-right absolute position
- Success feedback: "Copied!" tooltip fades in/out

**Toggle Switches:**
- Same design as widget toggle
- Aligned right in card rows
- Label descriptions: text-sm with helper text below

---

### 4. Mock Login Screen

**Layout:**
- Centered card: max-w-md
- Full-height viewport centering: min-h-screen flex items-center justify-center
- Logo placeholder area: h-12 mb-8
- Form spacing: space-y-6

**NuvemShop Style Elements:**
- Clean, minimal design
- Email/Password fields: Same style as registration
- "Entrar" button: Full-width, h-12
- "Esqueci minha senha" link: text-sm, positioned below button

---

## Animations & Micro-Interactions

**Input Focus:**
- Ring appears with 150ms ease-out
- Label color shifts subtly
- Border emphasizes

**Button Interactions:**
- Hover: Slight lift (translate-y-[-1px]) + shadow increase
- Active: Press down (translate-y-[1px])
- Loading: Spinner replaces text with smooth fade

**Card Transitions:**
- Entry: Fade + slide up (opacity 0→1, translate-y-4→0)
- Duration: 300ms ease-out
- Stagger: Multiple cards animate sequentially with 50ms delay

**Form Validation:**
- Success icon: Scale animation (scale-0 to scale-100) with bounce
- Error shake: Horizontal vibrate animation (2px left/right, 3 times)

---

## Accessibility Standards

**Form Accessibility:**
- All inputs have associated labels (sr-only if visually hidden)
- Error messages announced via aria-live regions
- Focus visible states with high contrast outlines
- Keyboard navigation: Tab order logical, Enter submits form
- ARIA labels on icon-only buttons

**Color Independence:**
- Never rely solely on color for state indication
- Use icons + text for success/error states
- Maintain 4.5:1 contrast ratio minimum

---

## Responsive Behavior

**Breakpoints:**
- Mobile: < 768px - Stack all elements, full-width buttons
- Tablet: 768px - 1024px - 2-column dashboard grid
- Desktop: > 1024px - Full 3-column layout

**Widget Responsiveness:**
- Maintains max-w-md on all screens
- Padding reduces from p-8 to p-6 on mobile
- Font sizes remain consistent (no scaling down)

**Dashboard Responsiveness:**
- Sidebar collapses to hamburger menu on mobile
- Cards stack vertically < 768px
- Embed code scrolls horizontally if needed

---

## Special Considerations

**Embed Widget Isolation:**
- Widget should work in any landing page context
- Reset all styles to avoid inheritance conflicts
- Use Shadow DOM if possible for true isolation
- Provide iframe fallback option

**Progressive Enhancement:**
- Form works without JavaScript (basic HTML validation)
- CNPJ mask gracefully degrades to plain input
- API failures show clear, actionable error messages

**Trust Signals:**
- Security badge near CNPJ input (small lock icon)
- "Seus dados estão seguros" micro-copy
- Professional, polished design builds credibility