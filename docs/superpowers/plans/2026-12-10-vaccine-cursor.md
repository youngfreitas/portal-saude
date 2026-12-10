# Vaccine Desktop Cursor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the desktop mouse cursor on the public Saúde Ubatuba portal with a custom icon-style vaccine syringe SVG that switches to a clickable highlight on hover and an injecting frame on `:active`, leaving mobile and `/admin` untouched.

**Architecture:** Three self-hosted 32×32px SVG cursor assets live in `public/assets/cursor/` (`syringe-default.svg`, `syringe-pointer.svg`, `syringe-inject.svg`) with hotspot `(2, 2)` aligned to the needle tip. A dedicated stylesheet `src/styles/cursor.css` imported last in `src/app/layout.tsx` applies the cursors strictly inside `@media (hover: hover) and (pointer: fine)` scoped to `html:has(main[data-site="public"])` (enabled by adding `data-site="public"` to `<main>` in `src/app/(public)/layout.tsx`), preserving native `text`, `grab`/`grabbing`, and `not-allowed` cursors.

**Tech Stack:** Next.js 15 (App Router), Vanilla CSS, inline/static SVG, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-vaccine-cursor-design.md`

## Global Constraints

- Active only on desktop fine-pointer devices via `@media (hover: hover) and (pointer: fine)`; mobile/touch remains unmodified.
- Scoped only to the public portal (`main[data-site="public"]`); `/admin` keeps native cursors.
- Zero JavaScript, zero external requests (LGPD-compliant), 100% local assets under `public/assets/cursor/`.
- All SVG cursor files must declare explicit `width="32"`, `height="32"`, and `viewBox="0 0 32 32"`, with high-contrast white+dark double outline and needle tip hotspot at `2 2`.
- Do not add a wrapper element in `src/app/(public)/layout.tsx` that breaks `body { display: flex; flex-direction: column }` + `main { flex: 1 }`.
- Preserve native `cursor: text` on text inputs/textareas/contenteditable, `cursor: grab`/`grabbing` on `.umap-stage`, and `cursor: not-allowed` on disabled controls.

## Review Focus

- Inline `cursor: 'pointer'` on `CookiePrefsButton` in `src/components/consent/ConsentGate.tsx` would block `:hover` and `:active` vaccine cursor rules unless moved to CSS.
- Clicking a disabled button (`:disabled` or `[aria-disabled="true"]`) must stay `not-allowed` instead of switching to the inject syringe on `:active`.
- Selecting text in an `<input>` or `<textarea>` (`:active`) must stay `text` instead of inheriting the inject syringe from `body:active`.
- Panning the units map (`.umap-stage` / `.umap-stage.is-panning`) must keep `grab`/`grabbing` while interactive SVG pins (`.umap-pin`, `.umap-cluster`, `.umap-poly.has-units`) still get the clickable/inject syringe.
- All three SVG cursors must stay completely inside the `32×32` `viewBox` without clipping and remain visible on both `#ffffff` and `#003a6e` surfaces.

---

### Task 1: Create the 3 SVG vaccine cursor assets with automated asset-integrity tests

**Files:**
- Create: `tests/cursor.test.ts`
- Create: `public/assets/cursor/syringe-default.svg`
- Create: `public/assets/cursor/syringe-pointer.svg`
- Create: `public/assets/cursor/syringe-inject.svg`

**Interfaces:**
- Consumes: none
- Produces: `/assets/cursor/syringe-default.svg`, `/assets/cursor/syringe-pointer.svg`, `/assets/cursor/syringe-inject.svg` (all 32×32 SVGs with hotspot `2 2`)

- [ ] **Step 1: Write the failing test in `tests/cursor.test.ts`**

Test that all 3 SVG files exist in `public/assets/cursor/`, have valid `<svg` roots with `xmlns="http://www.w3.org/2000/svg"`, explicit `width="32"`, `height="32"`, `viewBox="0 0 32 32"`, white contrast outline (`#ffffff`), and are distinct across the 3 states.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/cursor.test.ts`
Expected: FAIL because `public/assets/cursor/syringe-*.svg` do not exist yet.

- [ ] **Step 3: Create `syringe-default.svg`, `syringe-pointer.svg`, and `syringe-inject.svg` in `public/assets/cursor/`**

Save the approved 32×32 SVG syringe icons (default blue/cyan liquid with plunger drawn back; pointer teal/emerald highlight; inject shifted forward with plunger pressed down and droplet + action marks at tip).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/cursor.test.ts`
Expected: PASS

- [ ] **Step 5: Commit Task 1**

```bash
git add docs/superpowers/specs/2026-12-10-vaccine-cursor-design.md docs/superpowers/plans/2026-12-10-vaccine-cursor.md public/assets/cursor tests/cursor.test.ts
git commit -m "feat: add SVG vaccine cursor assets for desktop portal"
```

---

### Task 2: Wire desktop-only public CSS rules, `data-site="public"`, and `ConsentGate` cursor class

**Files:**
- Modify: `tests/cursor.test.ts`
- Create: `src/styles/cursor.css`
- Modify: `src/app/layout.tsx:10-16`
- Modify: `src/app/(public)/layout.tsx:24-26`
- Modify: `src/components/consent/ConsentGate.tsx:27-34`

**Interfaces:**
- Consumes: `/assets/cursor/syringe-default.svg`, `/assets/cursor/syringe-pointer.svg`, `/assets/cursor/syringe-inject.svg`
- Produces: `src/styles/cursor.css` imported in `src/app/layout.tsx`; `<main id="conteudo" tabIndex={-1} data-site="public">` in `src/app/(public)/layout.tsx`; `.su-cookie-prefs` without inline `cursor: 'pointer'` in `ConsentGate.tsx`

- [ ] **Step 1: Extend `tests/cursor.test.ts` with failing tests for CSS wiring, scoping, and review-focus guards**

Assert that:
1. `src/styles/cursor.css` exists, wraps rules inside `@media (hover: hover) and (pointer: fine)`, references all 3 SVG paths with `2 2` hotspot and native fallbacks, scopes to `html:has(main[data-site="public"])`, handles `:active` injection state, and preserves `cursor: text` (including `:active`), `cursor: grab` / `cursor: grabbing` for `.umap-stage`, and `cursor: not-allowed` (including `:active`) for disabled controls.
2. `src/app/layout.tsx` imports `@/styles/cursor.css` after `@/styles/admin.css`.
3. `src/app/(public)/layout.tsx` sets `data-site="public"` on `<main id="conteudo" ...>` without adding a flex-breaking wrapper element.
4. `src/components/consent/ConsentGate.tsx` does not hardcode inline `cursor: 'pointer'`.

- [ ] **Step 2: Run test to verify new assertions fail**

Run: `npx vitest run tests/cursor.test.ts`
Expected: FAIL because `src/styles/cursor.css`, `data-site="public"`, and `ConsentGate` update are not implemented yet.

- [ ] **Step 3: Implement `src/styles/cursor.css` and update `layout.tsx`, `(public)/layout.tsx`, and `ConsentGate.tsx`**

- Create `src/styles/cursor.css` with desktop-only media query, public-site scoping, clickable hover rules, `:active` inject rules, and functional cursor exclusions (`text`, `grab`/`grabbing`, `not-allowed`) + `.su-cookie-prefs { cursor: pointer; }`.
- Import `@/styles/cursor.css` last in `src/app/layout.tsx`.
- Add `data-site="public"` to `<main id="conteudo" tabIndex={-1} data-site="public">` in `src/app/(public)/layout.tsx`.
- Update `CookiePrefsButton` in `src/components/consent/ConsentGate.tsx` to include class `su-cookie-prefs` and remove inline `cursor: 'pointer'`.

- [ ] **Step 4: Run full test suite, typecheck, and production build**

Run: `npm test && npm run typecheck`
Expected: All tests pass (0 failures) and TypeScript exits 0.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/styles/cursor.css src/app/layout.tsx src/app/\(public\)/layout.tsx src/components/consent/ConsentGate.tsx tests/cursor.test.ts
git commit -m "feat: apply desktop vaccine cursor CSS to public portal"
```
