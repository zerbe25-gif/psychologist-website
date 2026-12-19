# Removal of the legacy mobile presentation

Date: 2026-12-19

## Scope

This change removes the isolated previous mobile/tablet presentation. It does not implement a replacement mobile layout. Shared page structure and interactions remain. The main branch and published site are not changed by this branch.

## Removed

- Public mobile/tablet CSS rules in `style.css` gated by `legacy-home-mobile` or `legacy-shared-mobile`.
- Legacy mobile/tablet CSS rules in the inline stylesheet of `articles.html` gated by `legacy-articles-mobile`.
- Legacy root/body class markers from `index.html` and `articles.html`.
- The old compact animation mode in `drawer-motion.js`, including its legacy-class check, compact timing/distance overrides, and resize-triggered scene rebuild.
- The mobile-only article modal geometry branch in `articles.html`. The modal retains shared geometry (16px side inset and 24px top offset).

## Intentionally retained

- Shared drawer opening/closing and navigation behavior.
- Shared modal behavior, keyboard focus handling, and accessibility behavior.
- Base CSS and desktop presentation.
- General resize/orientation, scrolling, focus, and reduced-motion behavior not exclusive to the removed legacy presentation.
- Responsive owner/developer-panel controls, which are not part of the public mobile layout.

## Expected visual consequence

The former mobile/tablet layout is no longer provided. Narrow viewports use the remaining base/desktop presentation until a new mobile layout is designed and implemented. This is intentional and is not a claim that the current mobile experience is finished.

## Validation

Validation results will be added after checks complete against the final commit.
