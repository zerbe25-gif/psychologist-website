# Mobile Website Project — Working Plan

**Project:** Mobile version of the psychologist's website  
**Repository:** `zerbe25-gif/psychologist-website`  
**Status:** Started — Phase 1 (review of the supplied mobile prototype)  
**Reference prototype:** user-provided file `Сайт Моб. 4.html` (uploaded 2026-12-25; the original upload is a conversation attachment, not yet committed to this repository).

## 1. Project purpose

Create a dedicated mobile experience for phones. It should preserve and duplicate the relevant information from the existing website while using a distinct, thoughtfully adapted mobile design.

The existing desktop/tablet website remains the source of truth for content. The mobile experience must not break, restyle, or otherwise interfere with the desktop/tablet experience.

This is a long-running project. At the beginning of each new work session, read this document first, check the current phase and decisions, and update the status and notes as work progresses.

## 2. Scope and boundaries

- Target phones only. Do not introduce mobile-specific behavior for desktop or tablet.
- Keep mobile implementation isolated from existing desktop/tablet layout and behavior.
- Reuse the site's actual content and assets where appropriate; do not silently rewrite or omit sections.
- The mobile visual design may differ from the desktop site and from the supplied prototype, subject to the decisions recorded here.
- Do not publish or merge implementation changes without the user's explicit approval.
- Do not begin broad desktop refactoring as part of this project.
- Add new requirements only when agreed with the user and record them in this document.

## 3. Long-term phases

| Phase | Work | Status |
|---|---|---|
| 1 | Inspect the supplied mobile HTML prototype: structure, content, CSS, JavaScript, assets, interactions, and limitations. Compare its content with the live site's source of truth. | **In progress — initial implementation covers three technical sub-tasks; keyboard, safe-area, articles, and image verification remain** |
| 2 | Define the mobile information architecture and content parity checklist. Identify any missing, duplicated, placeholder, or demo-only content and agree how it should behave. | Not started |
| 3 | Explore and approve the visual direction: palette, typography, spacing, cards, buttons, imagery, and component language. | Palette direction selected; detailed design pending |
| 4 | Plan responsive behavior for different phone widths, heights, pixel densities, orientations, browser chrome, and safe areas. | Not started |
| 5 | Implement the phone-only layout and interactions in an isolated way, without affecting desktop/tablet. | **Initial isolated implementation in PR #124; not yet released** |
| 6 | Add restrained motion and visual details, with reduced-motion support and no unnecessary effects. | Not started |
| 7 | Test content, navigation, touch interactions, forms, scrolling, and layout across representative iPhone/iOS Safari and Android/Chrome devices and viewport sizes. | **CI browser scenarios added; physical-device checks remain** |
| 8 | Review the finished mobile experience with the user, make agreed corrections, and prepare a separately approved release. | Not started |

## 4. Design direction and palette decision

The selected direction is a **hybrid of Option A (“Warm Classic”) and the light neutrals from Option C**.

Use these starting color tokens from the proposed concepts:

| Role | Color | Source / note |
|---|---|---|
| Light cool gray | `#F2F4F5` | Option C; replaces the two light ivory tones from Option A |
| White | `#FFFFFF` | Option C; replaces the two light ivory tones from Option A |
| Deep graphite / blue-gray | `#253441` | Option A |
| Teal accent | `#275E63` | Option A |
| Muted gold accent | `#B68F52` | Option A |

This is the selected palette direction, not yet a final mapping of every token to every component. Surface, border, active-state, and text colors may be refined during visual design, while retaining the approved direction unless the user changes it.

## 5. Mobile compatibility requirements

The implementation and testing must account for:

- Different phone viewport widths and heights, including compact and large phones.
- iPhone and Android devices, including iOS Safari and Android Chrome.
- Portrait and landscape orientation.
- Safe-area insets (notches, Dynamic Island, rounded corners, and bottom home-indicator area).
- Dynamic browser toolbars and viewport-height changes.
- On-screen keyboard behavior, especially when forms or text inputs are focused.
- Touch target size, tap behavior, swipe gestures, and accidental gesture conflicts with vertical scrolling.
- Readable typography, sufficient contrast, and content that does not clip or overflow.
- Reduced-motion preferences and graceful behavior when animation is unavailable.

Do not assume that one fixed phone width or one viewport-height value represents all devices.

## 6. Motion and visual effects

Use subtle, purposeful effects only: gentle entrance/section transitions, restrained state changes, and clear touch feedback where useful. Avoid decorative motion that distracts from reading or slows interaction. Respect `prefers-reduced-motion`; essential information and functionality must never depend on animation.

## 7. Isolation and implementation principles

- First inspect the existing repository's routing, page structure, stylesheets, scripts, and GitHub Pages/Jekyll conventions before choosing the implementation architecture.
- Define an explicit phone-only activation strategy after inspecting the current site. Do not assume a breakpoint or device-detection method before that review.
- Namespace mobile styles and scripts, or use a separate mobile document/entry point if that proves safer after the architecture review.
- Avoid global selectors and global JavaScript side effects that can affect the desktop/tablet site.
- Do not alter existing desktop/tablet rules merely to make the mobile version work.
- Keep content sources consistent so that duplicated information does not drift over time.
- Keep forms, contact links, article destinations, and other real actions functional; demo alerts and placeholder links are not acceptable in the finished site.
- Preserve accessibility basics: semantic structure, keyboard focus where relevant, accessible names, contrast, and reduced-motion support.

## 8. Phase 1 — initial inspection notes for the supplied prototype

The uploaded file is a self-contained HTML prototype with inline CSS and JavaScript. Initial inspection found:

### Structure and content
- A mobile shell with a maximum width of 430px.
- A dynamic header with tall and compact modes.
- A vertically scrolling sequence of six main sections: home, method, three dimensions, practice topics, therapy formats/duration, and education.
- A separate seventh articles view.
- A slide-in navigation menu and a booking modal.
- Practice topics are implemented as an accordion; article categories are implemented as filter chips.
- The prototype includes contact rows and a booking call to action.

### Styling and layout
- The prototype uses Cormorant Garamond and Inter from Google Fonts.
- It defines its own color variables; the current prototype palette is ivory/warm paper, graphite, teal, and muted gold. This will be adapted to the approved hybrid palette above.
- The shell uses `100vh` with `100dvh` fallback/override, a 430px maximum width, and hidden overflow on the document. Scrolling occurs inside the main content and articles view.
- Only one media query was found: `max-width: 520px`.
- Safe-area viewport metadata is present (`viewport-fit=cover`), but the inspected CSS does not yet demonstrate complete safe-area padding for all fixed/overlay controls.

### JavaScript and interactions
- The header state is updated with `IntersectionObserver`.
- Navigation scrolls to sections; the article view opens separately.
- The menu, booking modal, accordion, and article filters are controlled by inline event handlers.
- A global horizontal swipe listener on the phone shell opens/closes the article view. It needs testing to ensure it does not interfere with vertical scrolling, browser navigation gestures, or controls.
- The booking submission currently displays a demo alert rather than sending a real request.
- Some article links are placeholders that prevent navigation and display a demo alert.
- One contact link is a placeholder for Facebook.
- The prototype's contact details and some article/content details must be checked against the current live website before reuse.

### Initial risks to verify during Phase 1
- Nested scrolling and `overflow: hidden` behavior on iOS Safari and Android browsers.
- Dynamic viewport height and keyboard behavior in the booking modal.
- Safe-area spacing at the top and bottom of the phone screen.
- Whether the full content of every section and all article destinations are represented.
- Whether image assets are real site assets or embedded prototype-only placeholders.
- Whether the 430px shell and current typography scale work on smaller phones.
- Whether swipe navigation is necessary and reliable; it should not compromise normal touch scrolling.

These are inspection findings and questions, not a final implementation specification. Verify them against the repository and live site before coding.



## 8.1 Phase 1 — comparison with the current website (25 December 2026)

The prototype has been compared with the current `main` versions of `index.html`, `articles.html`, and `style.css`.

### Content already represented in the prototype
- Main introduction and the “О Методе” section.
- The three dimensions: psychological, social, and biological.
- All seven practice-topic headings and their explanatory text.
- The short-term, long-term, and introductory therapy-duration descriptions.
- Five education entries (the core medical and psychoanalytic credentials).
- A small static articles preview and a separate articles listing view.

### Confirmed content gaps or mismatches
1. **Education:** the current website includes an additional entry, “Групповая психотерапия” (advanced training; project leader Robi Friedman, Israel), which is absent from the prototype.
2. **Education wording:** the current website's “Повышение квалификации «Теория психоанализа»” description is “Изучение трудов З. Фрейда. Ведущий: Александр Непомнящий (Франция).” The prototype uses a different, more general description. The source-of-truth wording must be reconciled before implementation.
3. **Practice formats:** the prototype lists four formats (free diagnostic session, individual therapy, work with teenagers, work with couples). The main page does not present this same list as a section; the actual current price modal contains individual work, couples, and teenagers, with durations and prices. Do not assume the prototype's “free diagnostic session” is an existing paid-site offer without user confirmation.
4. **Pricing:** the current site has a separate cost modal with service types, session durations, price ranges, and a note that cost is discussed individually at the first meeting. The prototype has no pricing content or route to it.
5. **Contacts:** prototype contact details are incomplete/placeholders and do not match the live site. The current website lists `SergeiT2026@gmail.com`, phone `+49 177 3469616`, a Facebook profile, and WhatsApp. The prototype uses a different email, a shortened phone number, and a Facebook link that is disabled by JavaScript.
6. **Booking:** the prototype has a visual booking modal but no HTML form. Its submit button only shows a demo alert. The current site has a real booking/request flow and WhatsApp contact route. The final mobile version must use a real, agreed submission path rather than the demo alert.
7. **Articles:** the current articles page is generated from the site's Jekyll article content; the prototype hard-codes a small subset (two full-list cards and three preview items). Its article links display demo alerts instead of opening article content. The mobile version must reflect the current article collection and real article destinations.
8. **Article categories:** prototype filter labels and category values need to be compared with the actual categories/tags used by the Jekyll article collection before reproducing filters.
9. **Images:** the prototype includes one embedded image; other preview thumbnails are placeholders. Real image selection and reuse must be checked against the assets already used by the current website.

### Technical observations to carry forward
- The prototype is a single HTML document with inline CSS and one inline JavaScript block. Its main content scrolls inside `.main-flow`; the articles view is a separate overlay panel.
- The document and shell use hidden overflow, while the content and article panel scroll independently. This is a key iOS Safari/Android browser test item, not an implementation decision.
- The prototype uses `100vh` and `100dvh`, a 430px maximum shell width, and only one `max-width: 520px` media query.
- A shell-wide horizontal touch-swipe handler opens/closes the article panel. It must be evaluated for conflicts with normal vertical scrolling, browser edge gestures, and controls.
- Header state depends on `IntersectionObserver` and a threshold of 0.52. This behavior should be checked on short screens and sections whose height exceeds the viewport.
- Menu and booking layers are positioned inside the phone shell. Safe-area insets and keyboard resizing have not yet been comprehensively handled.
- The current website uses shared files such as `style.css`, `script.js`, `site-header.js`, and `drawer-motion.js`, as well as existing modal/contact/booking behavior. The mobile implementation architecture must be selected only after tracing these dependencies and deciding how content and actions can be reused safely.

### Phase 1 status
**Prototype structure and initial content comparison: reviewed.**  
**Phase 1 remains in progress:** a full content/assets audit and a final list of content decisions still need to be completed before implementation architecture is chosen.

## 11. Updated next step

Complete Phase 1 by reconciling all remaining content and assets: exact section copy, education details, practice formats, cost information, contact links, booking submission behavior, article collection/categories/URLs, and image assets. Record which content is to be duplicated, which elements are mobile-specific presentation, and which details require the user's decision. Do not start implementation until this inventory is agreed.


## 8.2 Phase 1 — required technical sub-tasks

Track these as five separate sub-tasks within Phase 1 (prototype study). They are not separate project phases:

1. **Nested scrolling:** test the prototype's independently scrolling content/article containers and document-level `overflow: hidden` on iOS Safari and Android browsers. Check vertical momentum, scroll boundaries, background scroll locking, and modal/drawer scrolling.
2. **Horizontal swipe behavior:** test the shell-wide swipe handler that opens/closes the article view. Ensure it does not hijack vertical scrolling, interfere with controls, or conflict with browser edge/back gestures. Keep or redesign the gesture only after testing.
3. **Dynamic viewport height:** test the current `100vh` / `100dvh` sizing as browser toolbars appear/disappear and when orientation changes. Avoid clipped content and unstable fixed panels.
4. **On-screen keyboard:** test the booking modal and all inputs with the iOS/Android keyboard open. Ensure focused fields, submit controls, modal scrolling, and close controls remain reachable.
5. **Safe-area insets:** verify top and bottom padding around the notch/Dynamic Island, status area, rounded corners, and home-indicator area for fixed headers, menu, drawers, and modals.

## 8.3 Content authority and parity — user decision

**The current browser/desktop website is the sole source of truth for mobile content.** Mobile may change layout, interaction, and presentation, but the substance and current factual details must match the browser version. Add missing material from the browser version and remove outdated, placeholder, invented, or extra prototype content. Do not edit the browser version as part of this mobile work.

The user has clarified that the free diagnostic meeting is an intended mobile feature, despite it not appearing as a dedicated item in the current repository's browser-page source. For the mobile version, include it as a selectable item in “Форматы совместной работы” that opens a compact information modal with:
- Title: “Бесплатная диагностическая сессия”.
- Duration: 30 minutes.
- Price: free; no payment required.
- Purpose: getting acquainted.
This is a mobile-specific presentation of the user's confirmed requirement. Do not add or change this item on the browser site.

### Content to bring into mobile from the browser site

- **Method:** use the browser site's current description of the integrative psychodynamic approach and biopsychosocial model, including the relation between inner psychological processes, social/cultural context, and biological factors. Preserve the accompanying therapeutic-alliance quote and its attribution.
- **Three dimensions:** preserve all three current topics and explanations: psychological level, social context, and biological resource.
- **Practice requests:** preserve all seven current topics and their complete descriptions: relationships; communication with children; sexual identity; trauma and loss; emotional experiences; emigration; clinical conditions. Remove any shortened or altered prototype wording that changes the meaning.
- **Work rhythm:** preserve the current short-term therapy and long-term therapy descriptions and the “Ознакомительный формат” (5–10 meetings) description.
- **Education:** use all six current browser-site entries and their exact current descriptions: psychotherapist; psychiatrist; higher medical education (Samara State Medical University); St Petersburg School of Psychoanalysis; advanced training “Теория психоанализа” (including the current browser wording and named instructor); group psychotherapy training. The prototype's generic substitute wording for psychoanalytic theory must be replaced with the browser wording.
- **Contacts:** use the browser site's current email `SergeiT2026@gmail.com`, phone `+49 177 3469616`, and current Facebook profile. Use the existing WhatsApp link where the browser booking flow offers it. Remove the prototype's incorrect/placeholder email, truncated phone, and disabled Facebook link.
- **Prices:** reproduce the current browser site's values exactly in the mobile cost modal:
  - Individual work — 50 minutes — 40–50 € / 4000–5000 ₽.
  - Work with couples — 60–90 minutes — 60–80 € / 6000–8000 ₽.
  - Work with teenagers — 50 minutes — 40–50 € / 4000–5000 ₽.
  - Note: “Стоимость обсуждается индивидуально на первой встрече.”
- **Articles:** for now, preserve the current browser site's article titles, images, categories, and actual destinations rather than relying on prototype demo cards or alert-only links. The detailed articles-page design and behavior are a separately planned work item; do not expand that work during the current content pass unless needed to establish parity.
- **Booking:** reproduce the browser site's real booking modal content and submission behavior in a mobile-sized modal, not a demo alert. Current browser form fields are name, email, requested format, and optional request/message; the current site submits to its configured Formspree endpoint and shows success/error feedback. Preserve the WhatsApp contact route. Adapt sizing, scrolling, keyboard handling, and safe areas for phones without changing the meaning or removing fields.

### Mobile menu and cost modal requirement

Add a **“Стоимость”** item to the mobile menu directly **below “Статьи”**, as the last menu item. Selecting it must open a compact modal/popup over the current mobile view; it must not navigate to a separate page. The modal must reproduce the exact price list and note above, with a close control and phone-friendly scrolling if needed.

### Image placeholders and future image task

Keep two clearly named image slots in the mobile content inventory:
- **Фото №1 — главное фото:** use as a temporary slot for the main/hero image; the user plans to provide a revised version of the image currently used on the browser site's home page.
- **Фото №2 — изображение раздела «О методе»:** currently shown in the prototype as a temporary repeat of Фото №1; the user will provide a separate final image or confirm reuse later.

Do not invent, generate, or select replacement photographs. When implementation reaches the image task, ask the user to upload the files and then provide the exact repository filenames, recommended dimensions/aspect ratios, and optimization requirements. The user intends to supply both images separately. The detailed articles imagery task remains separate.

### Booking and menu requirements — acceptance checks

- The booking button opens a modal, not a new page.
- The mobile modal contains the same information and fields as the browser booking modal and uses the same real submission route and success/error behavior.
- The “Стоимость” menu item appears immediately after “Статьи” and opens a modal, not a page.
- The free diagnostic item opens its own compact information modal and clearly states 30 minutes, free/no payment, and getting acquainted.
- All overlays remain usable with phone scrolling, safe-area insets, and the on-screen keyboard.

## 8.4 Phase 1 content-parity status

**User decisions now recorded:** browser site is the source of truth; free diagnostic meeting is included on mobile as a 30-minute free introductory meeting; cost is a modal opened from the last menu item after Articles; booking modal should match the browser flow; two image slots are reserved for later user uploads. Five technical checks (nested scrolling, horizontal swipe, dynamic viewport height, keyboard behavior, safe-area insets) are separately tracked within Phase 1.

**Repository cross-check note:** the current `main/index.html` source does not contain a dedicated “Бесплатная диагностическая сессия” entry or the phrase “диагностическая встреча”. The user's instruction is recorded as authoritative for the mobile version (30 minutes, free, getting acquainted). Before final content sign-off, reconcile this difference with the live browser page; do not change the browser version.

**Image source note:** the current desktop hero background references `images/photos/Fond-3.webp` with `images/photos/Fond-3.png` fallback. Treat this as a candidate reference for “Фото №1 — главное фото”, not as the final mobile image. The user plans to upload a revised image. “Фото №2 — изображение раздела «О методе»” remains a separate upload slot; the prototype currently temporarily reuses image 1.

**Still to complete in Phase 1:** verify exact method and all seven practice-topic copy blocks; verify the article source collection, image references, and category taxonomy; confirm the current live/browser contact and booking behavior against the repository; confirm whether the desktop hero asset above is the intended source for Фото №1; inventory the two image slots. Then produce the final parity checklist before implementation.



## 8.5 Initial mobile implementation — PR #124 (26 December 2026)

The first isolated mobile implementation is being prepared in **PR #124**. It is not part of `main` and is not live until the pull request is merged and GitHub Pages finishes deployment.

### Entry point and isolation
- Dedicated page: `mobile/index.html`, published by Jekyll at `/mobile/`.
- The mobile page owns its markup, CSS, and JavaScript. It does not import or alter the desktop `style.css` or `script.js`.
- Small phone-user-agent redirects are added to the existing home and articles entry documents. They recognize iPhone/iPod, Android phones, and Windows Phone. iPad/tablet and ordinary desktop user agents remain on the existing browser site; viewport width alone does not trigger a redirect.
- The mobile page links to the existing articles collection with a query flag that prevents the articles page from redirecting back to the mobile entry point.

### Content included in the first implementation
- Method description and therapeutic-alliance quote, using the current browser-page wording.
- Three dimensions, all seven practice topics, therapy rhythm, and all six current education entries.
- Current contact details and links.
- A “Стоимость” menu item directly after “Статьи”, opening a modal with the current three price entries and note.
- A separate “Бесплатная диагностическая сессия” modal stating 30 minutes, free/no payment, and getting acquainted.
- Booking fields matching the browser flow (name, email, requested format, optional message), using the configured Formspree endpoint, success/error feedback, and WhatsApp route.
- The two photo elements temporarily reference the existing `images/photos/Fond-3.webp` asset. This is only a provisional placeholder based on the known desktop asset; it is not the final image approval. Replace these references when the user supplies the two intended mobile images.

### Three technical sub-tasks implemented in the first pass
1. **Nested scrolling:** one main vertical content scroller; overlay panels scroll independently; the background content scroller is locked while menu/modals are open; momentum scrolling and overscroll containment are enabled.
2. **Horizontal swipe behavior:** the prototype's shell-wide touch-swipe listener has been removed. Articles are opened through explicit navigation controls. Horizontal gestures are therefore left to the browser and cannot trigger accidental page changes.
3. **Dynamic viewport height:** the mobile shell uses a viewport-height fallback and updates its height from `VisualViewport`/window resize events, covering browser-toolbar changes and orientation resizing.

### Automated checks added
- Phone user-agent routing versus desktop and iPad/tablet behavior.
- Vertical scroll range and explicit absence of shell-wide swipe navigation.
- Overlay/background scroll locking and current cost modal content.
- App-height update after viewport resize.
- Mobile files are included in browser-interaction and Lighthouse workflow path filters.

### Still open
- Test keyboard behavior in the booking modal on iOS Safari and Android Chrome.
- Complete safe-area and orientation checks on physical devices.
- Confirm the two final photo files with the user and optimize them.
- Review the article listing on a phone and confirm article images, categories, and actual reading destinations.
- Run all CI checks for PR #124 and review the built mobile page before merge.
- Keep desktop/tablet layout and existing desktop price/booking modal scroll behavior unchanged.

## 9. Session handoff checklist

At the start of each new chat/session:

1. Open this document from the repository.
2. Check the latest commit/PR state and current phase.
3. Review the current phase's unresolved items and decisions.
4. Continue only the agreed scope; do not silently skip phases or change approved decisions.
5. Update this document when a decision is made, a phase changes, or a task is completed.
6. Report clearly what is complete, what remains, and the next specific step.

## 10. Current next step

Complete the CI and code review for PR #124. If checks pass, review the built mobile page and merge only within the explicitly approved mobile-only scope. After deployment, test on real iPhone/iOS Safari and Android/Chrome devices, then continue with the remaining keyboard, safe-area, articles, and image tasks.


## 8.6 Phase 1 — booking keyboard and safe-area implementation (26 December 2026)

The fourth and fifth technical sub-tasks are being handled together in **PR #126** because keyboard appearance changes the usable visual viewport while safe-area padding determines where the booking controls and overlay edges can safely sit.

### Implementation in the isolated mobile page
- The booking overlay tracks VisualViewport height and vertical offset as the on-screen keyboard opens, closes, or changes the visible area.
- The booking sheet remains internally scrollable within the available viewport; the focused input/textarea is scrolled into view when focus or viewport dimensions change.
- The mobile header, content sections, navigation drawer, cost/diagnostic sheets, and booking sheet account for top, bottom, left, and right safe-area-inset values.
- Opening a dialog moves keyboard focus to its close control; closing restores focus to the opener. Tab navigation is kept within the active dialog.
- The work is restricted to mobile/index.html plus automated interaction tests. Desktop/tablet styles and existing desktop booking/cost modal behavior are not changed.

### Automated acceptance checks added
- Simulate the visual viewport shrinking to represent the on-screen keyboard and verify the booking field and submit control remain reachable.
- Verify safe-area declarations on all four edges and viewport-fit=cover.
- Verify dialog focus placement, Escape closing, and focus restoration.
- Verify viewport height updates after landscape orientation changes.

### Status and remaining verification
- PR #126: https://github.com/zerbe25-gif/psychologist-website/pull/126
- Automated CI checks must pass before merge and publication.
- Browser emulation cannot fully reproduce native iOS/Android keyboards or physical device safe areas. After publication, confirm on a real iPhone with Safari and an Android phone with Chrome.
- Final photo assets and the dedicated mobile article-reading experience remain separate outstanding tasks.
