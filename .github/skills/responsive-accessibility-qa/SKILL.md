---
name: responsive-accessibility-qa
description: Audit and repair responsive layout, mobile usability, accessibility, and cross-device regressions on the Selo Cavalcanti website.
---

# Responsive & Accessibility QA

## Read first
Read `editorial-lab/catalogo-web.md`, `editorial-lab/LEIA-ANTES-DE-CRIAR.md`, and the archived `responsive-ui-qa` and `conversion-accessibility-polish` skills.

## Test matrix
- Narrow phone (320–360 CSS px), typical phone (375–430), tablet/narrow container, laptop, wide desktop.
- Critical routes and states: default, logged out/in, loading, empty, error, long text, menus open, modals, forms, reader controls, subscription and editor flows as applicable.
- Touch, keyboard, zoom/reflow, focus visibility, reduced motion.

## Diagnose before fixing
Inspect container constraints, intrinsic sizing, min-width, flex/grid behavior, wrapping, overflow, stacking contexts, fixed/sticky elements, safe areas, and event handling. Reproduce the issue first. Fix the root cause rather than adding arbitrary viewport offsets.

## Accessibility
Check semantic landmarks and heading order, labels, accessible names, keyboard operation, focus management, visible focus, contrast, target sizes, announcements, and alternatives to pointer-only interactions. Avoid dark patterns and unclear pricing/commitment.

## Verification
Test both mobile and desktop after every responsive change. Include long labels/content and at least one intermediate width. Record route, viewport, state, result, and any untested cases. Do not claim a visual or accessibility test was run without evidence.
