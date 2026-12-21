# EgimuLMS — Agent Guidelines

## Project Documentation
- Product Requirements: `docs/PRD.md`
- Architecture & Implementation Plan: `docs/IMPLEMENTATION_PLAN.md`
- Design System: `docs/DESIGN.md`
- Infrastructure Guide: `docs/SETUP_INFRA.md`

## Design system
- Follow `docs/DESIGN.md` for color, type, spacing, shapes, motion, and components. Use its tokens through Tailwind classes or CSS variables in `src/app/globals.css`; never hard-code hex, px, or font values.
- If the project already has finished pages, read one before building another and reuse its logo, fonts, header, footer, buttons, drawings of the product and facts (names, prices, opening hours) exactly. Where a finished page and DESIGN.md differ, the finished page wins.
- What a page shows, and in which order, comes from this product and the request: DESIGN.md was made from another company's site, so do not reuse its page story, pictures or copy. On a marketing page, show the product itself on the first screen (the app's screen, the goods, the place, the work) with the main action beside it, and put what people come for (buying, booking, signing up) high on the page. Add one visual idea from the product's name or what it does; it supports the product and never takes its place. Where DESIGN.md gets in the way of the request or the audience, keep its colors and type, and change the sizes and the layout.
- Before finishing UI work, check the result against DESIGN.md, the finished pages and the request.
