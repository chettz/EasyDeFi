# EasyDeFi Design System (EDS) v1

> Status: **Locked for foundations** (2026-12-04)  
> Source of truth for product UI. `DESIGN.md` remains a **Toss reference only** — do not treat it as EasyDeFi tokens.  
> Goal: keep the calm Korean fintech tone already in the app/Figma, while ending ad-hoc one-off edits.

---

## 1. Product brief (what this system is for)

| Axis | Decision |
|------|----------|
| Product | Mobile-web DeFi wallet for Korean users (deposit → earn → withdraw) |
| Job | Make money moves feel clear, safe, and one-step-at-a-time |
| Audience | Non-crypto-native adults; Toss-level literacy, not trader terminals |
| Voice | 해요체, short, actionable; no jargon without a plain gloss |
| Mood | Cold-neutral white canvas, restrained chrome, one clear next action |

**Identity vs Toss:** EasyDeFi borrows Toss *discipline* (cool greys, sparse hierarchy, generous radius), but is **not** TDS. Distinctive EasyDeFi choices that stay locked:

1. **IBM Plex Sans KR** as the only UI face (not Pretendard / TPS).
2. **Ink primary CTA** (`#191F28`) for money commitment (“넣기 / 예치하기 / 현황 보기”).
3. **Brand blue** only for yield, links, and selected chrome — not every button.
4. **Page skeletons** (opacity pulse bars) for route/data waits — not 3-dot loaders as the default page state.
5. **Floating glass tab bar** as the app shell chrome.

---

## 2. Color

### 2.1 Primitive palette (base)

| Token | Hex | Role |
|-------|-----|------|
| `color.white` | `#FFFFFF` | Canvas, elevated cards |
| `color.grey.50` | `#F9FAFB` | Rare weak fill |
| `color.grey.100` | `#F2F4F6` | Secondary surface, icon wells, desktop shell backdrop |
| `color.grey.150` | `#DBDBE0` | Skeleton bones, soft chrome borders |
| `color.grey.200` | `#E5E8EB` | Default divider / card stroke |
| `color.grey.300` | `#D1D6DB` | Disabled / quiet control |
| `color.grey.400` | `#B0B8C1` | Reserved (disabled text strong) |
| `color.grey.500` | `#8B95A1` | Tertiary text, hints, meta |
| `color.grey.600` | `#6B7684` | Quiet icons / inactive tab |
| `color.grey.700` | `#4E5968` | Secondary body when more weight is needed |
| `color.grey.800` | `#333D4B` | Reserved |
| `color.grey.900` | `#191F28` | Primary text, ink CTA |
| `color.blue.50` | `#E8F3FF` | Brand-weak surface (sparingly) |
| `color.blue.500` | `#3182F6` | Brand accent |
| `color.red.500` | `#F04452` | Danger / failed status |
| `color.orange.500` | `#D9730D` | Warning accent (with weak fill `#FFF4E5`) |

**Do not invent new hex in screens.** If a value is missing, extend this table first.

### 2.2 Semantic aliases (product-facing)

| Token | Maps to | Use |
|-------|---------|-----|
| `bg.canvas` | `white` | App shell / page |
| `bg.surface` | `grey.100` | Icon circle, secondary block, desktop frame |
| `bg.elevated` | `white` | Cards on canvas |
| `bg.cta.ink` | `grey.900` | Primary money CTA fill |
| `bg.cta.brand` | `blue.500` | Rare; only when ink CTA is already present or flow is brand-led |
| `text.primary` | `grey.900` | Titles, amounts |
| `text.secondary` | `grey.700` | Supporting body |
| `text.tertiary` | `grey.500` | Hints, captions, empty copy |
| `text.inverse` | `white` | On ink/brand fills |
| `text.brand` | `blue.500` | APY, text links (“상세 보기”, “전체 보기”) |
| `text.danger` | `red.500` | Failed / destructive |
| `text.money.in` | `blue.500` | Incoming signed amounts (입금) |
| `text.money.out` | `grey.900` | Outgoing signed amounts |
| `border.default` | `grey.200` | Cards, rows, hairlines |
| `border.chrome` | `grey.150` | Soft chrome (header pill, older frames) |
| `border.focus` | `blue.500` | Focused inputs |
| `overlay.scrim` | `grey.900` @ 40% | Modal / sheet backdrop |
| `skeleton.bone` | `grey.150` | Loading bars |

### 2.3 Color rules

1. **One hero action per screen** uses `bg.cta.ink`. Secondary actions are text links (`text.brand`) or quiet outline — not a second filled CTA of equal weight.
2. Blue is for **meaning** (yield, navigation affordance, incoming money), not decoration.
3. No purple fills, glow stacks, or gradient washes on chrome.
4. Cards stay `bg.elevated` + `border.default`. Do not tint earn cards lavender or brand-weak by default.

---

## 3. Typography

| Token | Spec |
|-------|------|
| Family | **IBM Plex Sans KR** only (Regular / Medium / SemiBold / Bold) |
| Numbers | `tabular-nums` on balances, APY, and list amounts |
| Case | Sentence case; no ALL-CAPS labels |

### Type ramp

| Style | Size | Weight | Line | Tracking | Use |
|-------|------|--------|------|----------|-----|
| `display` | 36px | 700 | 1.2 | -0.03em | Home total asset |
| `h1` | 28px | 700 | 1.3 | -0.02em | Screen titles |
| `h2` | 22px | 700 | 1.3 | -0.015em | Section titles (거래내역) |
| `h3` | 20px | 700 | 1.3 | -0.02em | Card amount emphasis |
| `title` | 16–18px | 700 | 1.3 | -0.02em | Card titles, list primary |
| `body` | 15px | 500 | 1.4 | 0 | Default UI copy |
| `body.sm` | 13–14px | 500 | 1.4 | 0 | Meta, hints, links |
| `caption` | 11–12px | 400–500 | 1.3 | 0 | Timestamps, tertiary |

**Link weight:** brand text links use **Medium 500**, never Bold 700.

---

## 4. Layout & spacing

| Token | Value | Use |
|-------|-------|-----|
| Space unit | **4px** | All spacing snaps to 4 |
| `space.page-x` | 20–24px | Horizontal page padding |
| `space.section` | 20px | Between major home blocks |
| `space.card` | 16–18px | Card inner padding |
| `space.row` | 10–12px | List row vertical rhythm |
| Shell width | **390px** max | Mobile product shell; desktop shows `bg.surface` around it |

**Alignment:** left-aligned content by default. Amounts right-align in list rows. CTAs stretch full content width.

**Structure (home):** balance → one ink CTA → optional hint → product card → recent txs (max **4**). No quick-action icon row competing with the CTA.

---

## 5. Radius & elevation

| Token | Value | Use |
|-------|-------|-----|
| `radius.xs` | 4px | Skeleton bars, tiny chips |
| `radius.s` | 8px | Small controls |
| `radius.m` | 12px | Primary buttons / ink CTA |
| `radius.l` | 14px | Mid controls |
| `radius.xl` | 16px | Cards |
| `radius.2xl` | 20px | Header pills |
| `radius.full` | 999px | Icon wells, filter chips, tab highlight |
| Elevation | **Flat by default** | Shadow only on floating tab glass / menus (`0 4px 16px` @ 8% black max) |

---

## 6. Motion

| Token | Value |
|-------|-------|
| Ease | `cubic-bezier(0.22, 0.61, 0.36, 1)` |
| Fast | 120ms (press) |
| Base | 200ms (toggle / highlight) |
| Slow | 320ms max (sheet) |

Rules: no bounce overshoot, no parallax, **no skeleton shimmer gradient**. Skeleton uses opacity pulse only (`1 → 0.45 → 1`, ~1.2s). Respect `prefers-reduced-motion`.

---

## 7. Components (v1 inventory)

Foundations first; build/refactor in this order:

1. **Text styles** — ramp above  
2. **Button** — `ink` (filled grey.900), `brand` (rare), `quiet` (outline/ghost), `text` (blue link)  
3. **Card** — bordered elevated surface  
4. **List row** — icon well 32 + title/meta + amount/usd (transactions pattern is canonical)  
5. **Tab bar** — floating glass, single active pill  
6. **Page skeleton** — layout-faithful bones per route  
7. **Field / choice** — deposit network-token selectors  
8. **Sheet / modal** — confirm + sending spinner (action progress ≠ page skeleton)

---

## 8. Copy principles

- 해요체; one purpose per sentence.
- CTA names the outcome: “USDC 넣기”, “예치해서 이자 받기”.
- Empty states invite the next action; errors say what failed and what to do next.
- Do not invent live balances, APYs, or transactions in specs — use labeled placeholders.

---

## 9. Anti-patterns (explicitly banned)

- Purple / lavender product fills  
- Competing dual filled CTAs on one screen  
- Quick-action icon grids that duplicate the hero CTA  
- Pretendard / system-ui as product face  
- Skeleton shimmer stripes  
- Decorating with gradients, multi-layer glow, emoji as chrome  
- One-off hex that is not in §2

---

## 10. Adoption path

1. **Figma** — Variables collection `EDS / Color` + `EDS / Space` + text styles; bind home/assets/tx frames.  
2. **Code** — Expand `:root` in `globals.css` to semantic tokens; replace hardcoded hex incrementally starting with home + tab bar.  
3. **Do not** rewrite `DESIGN.md`; keep it as Toss research. New screens follow **this** file.

When Figma and code disagree, **EDS v1 wins** until a deliberate revision bumps the version.
