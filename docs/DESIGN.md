# EgimuLMS Design Language

A calm, high-clarity workspace design system built for long-form writing, mentoring reviews, and cross-timezone scheduling. Every surface prioritizes legibility, restraint, and predictable visual hierarchy.

---

## 1. Color Tokens

All UI colors must reference CSS variables from `src/app/globals.css` (or their mapped Tailwind v4 theme utilities). Never hard-code raw hex values in components.

### Surfaces & Ink
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--background` | `#ffffff` | Primary reading/writing canvas and cards |
| `--secondary` / `--sidebar-bg` | `#f6f5f4` | Warm off-white sidebar, subtle panels, table headers, and skeleton loaders |
| `--foreground` | `#000000` | Primary headings, active states, and body copy |
| `--muted-foreground` | `#615d59` | Secondary descriptions, navigation items, and helper copy |
| `--subtle-foreground` | `#706c67` | Metadata, timestamps, eyebrow labels (WCAG AA compliant ≥ 4.7:1) |
| `--border` | `#e6e6e6` | Hairline dividers, card outlines, and table rules |
| `--border-subtle` | `rgba(0, 0, 0, 0.08)` | Soft interior dividers and top-bar separation |

### Brand & Action
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--primary` | `#0075de` | Primary CTAs, active links, focus rings, and live indicators |
| `--primary-hover` | `#005bab` | Hover state for primary buttons |
| `--destructive` | `#dc2626` | Destructive actions and error states |

### Semantic Status Pills
| Tone | Background | Foreground | Border |
| :--- | :--- | :--- | :--- |
| **Blue** (Active / Mentor / YTB) | `#f2f9ff` | `#0068c5` | `rgba(0, 117, 222, 0.22)` |
| **Green** (Approved / Completed / TDV) | `#edf7f1` | `#1b6b3a` | `rgba(27, 107, 58, 0.22)` |
| **Amber** (Revision / Orphaned / Pending) | `#fdf6e7` | `#9a5b00` | `rgba(154, 91, 0, 0.22)` |
| **Red** (Absent / Blocked) | `#fdf2f2` | `#c81e1e` | `rgba(200, 30, 30, 0.22)` |
| **Purple** (Admin) | `#f5f2ff` | `#5b32b8` | `rgba(91, 50, 184, 0.22)` |
| **Gray** (Draft / Neutral) | `#f3f2f0` | `#524f4b` | `rgba(0, 0, 0, 0.09)` |

---

## 2. Typography

- **Font Family:** `Inter` (`--font-inter`) with system UI sans fallback; monospace (`--font-mono`) for `.ics` URLs and technical snippets.
- **OpenType Features:** `"cv02", "cv03", "cv04", "cv11"` with antialiased rendering for crisp tabular/UI legibility.
- **Hierarchy:**
  - **Page Title (`h1`):** `24px–28px` (`32px–40px` on landing), weight `700`, tight tracking `-0.025em`.
  - **Section Heading (`h2`):** `15px–19px`, weight `600`, tracking `-0.015em`.
  - **Body Copy:** `14px` UI default (`15px` / `1.7` line-height in `<DocumentEngine />`), weight `400`.
  - **Labels & Eyebrows:** `11.5px–12.5px`, weight `500`, uppercase tracking `0.04em` for section eyebrows.

---

## 3. Spacing, Radii & Elevation

### Radii
- `--radius-sm` (`4px`): Inputs, selects, tags, badges, icon buttons, and inline highlights.
- `--radius` (`8px`): Buttons, cards, accordions, popovers, and callout banners.
- `--radius-lg` (`12px`): Featured workspace frames and preview containers.
- `rounded-full`: Avatars, status dots, and primary marketing CTAs.

### Whisper-Quiet Shadows
Avoid heavy drop shadows. Depth is communicated through hairline borders and near-transparent layered shadows:
- `--shadow-xs`: `0 1px 2px rgba(0, 0, 0, 0.06)` (primary buttons, active segmented tabs)
- `--shadow-card`: `0 1px 3px rgba(0, 0, 0, 0.03), 0 0 0 1px rgba(0, 0, 0, 0.07)` (elevated cards)
- `--shadow-popover`: `0 4px 18px rgba(0, 0, 0, 0.04), 0 2px 6px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.08)` (popovers, floating menus, mobile drawer)

---

## 4. Layout & Navigation Patterns

- **App Shell:** Collapsible `240px` sticky desktop sidebar (`sticky top-0 h-screen`) that auto-collapses on focus views (writing workspace, onboarding, creation forms) with `Ctrl/Cmd + \` instant toggle and left-edge hover-peek.
- **Top Bar:** Sticky `48px` (`h-12`) bar with minimal non-ID breadcrumbs and the Notification Bell popover.
- **Editor Canvas:** Sticky formatting toolbar (`sticky top-12`) aligned directly beneath the top bar, paired with a clean single-canvas Tiptap surface and right-hand review rail on desktop.
- **Minimal Scrollbars:** Thin `6px` translucent scrollbars globally, with `.no-scrollbar` on horizontal mobile tab strips.
- **Responsive Mobile (`< 640px`):** Full-width search bars, 2-column filter/group/sort grids, stacked session action rows, dot indicators on compact month cells, and slide-in mobile navigation drawer.

---

## 5. Motion & Interaction Guidelines

- **Restraint First:** High-frequency daily actions (keyboard shortcuts, tab switches, roll-call toggles, core route navigation) remain instant with zero entrance delay.
- **Custom Easing Tokens:**
  - `--ease-out`: `cubic-bezier(0.23, 1, 0.32, 1)` — entrances, popovers, press feedback (`140–180ms`)
  - `--ease-in-out`: `cubic-bezier(0.77, 0, 0.175, 1)` — on-screen movement
  - `--ease-drawer`: `cubic-bezier(0.32, 0.72, 0, 1)` — mobile drawer slide (`220ms`)
- **Tactile Press Feedback:** Interactive controls use `.egimu-press` (`scale(0.98)` on `:active`, `140ms var(--ease-out)`).
- **Origin-Aware Popovers:** Popovers animate via CSS `@starting-style` (`opacity` + `scale(0.96)`) anchored to their trigger (`origin-top-right`, `origin-bottom`, `origin-left`, `origin-top`).
- **Skeleton Loaders:** Calm `--secondary` opacity pulse (`1.6s ease-in-out`) matching final page geometry for zero layout shift, applied only to data-heavy routes.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Disables transform/movement and skeleton pulses while preserving gentle `150ms ease` opacity/color state feedback.

---

## 6. Accessibility Floor

- Minimum WCAG AA text contrast (`≥ 4.5:1` for normal text, `≥ 3:1` for large text).
- Visible focus rings (`2px solid var(--ring)` with `2px` offset) on all interactive controls.
- No nested interactive elements (links styled as buttons use `buttonVariants` directly on `<Link>` / `<a>`).
- Minimum `24×24px` touch targets on inline icon buttons; hover-revealed controls remain visible on touch viewports and keyboard focus.
- Proper `role="dialog"`, `role="tablist"`, `aria-expanded`, `aria-selected`, and `Escape`/click-outside dismissal on overlays.
