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
| 1 | Inspect the supplied mobile HTML prototype: structure, content, CSS, JavaScript, assets, interactions, and limitations. Compare its content with the live site's source of truth. | **In progress** |
| 2 | Define the mobile information architecture and content parity checklist. Identify any missing, duplicated, placeholder, or demo-only content and agree how it should behave. | Not started |
| 3 | Explore and approve the visual direction: palette, typography, spacing, cards, buttons, imagery, and component language. | Palette direction selected; detailed design pending |
| 4 | Plan responsive behavior for different phone widths, heights, pixel densities, orientations, browser chrome, and safe areas. | Not started |
| 5 | Implement the phone-only layout and interactions in an isolated way, without affecting desktop/tablet. | Not started |
| 6 | Add restrained motion and visual details, with reduced-motion support and no unnecessary effects. | Not started |
| 7 | Test content, navigation, touch interactions, forms, scrolling, and layout across representative iPhone/iOS Safari and Android/Chrome devices and viewport sizes. | Not started |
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

## 9. Session handoff checklist

At the start of each new chat/session:

1. Open this document from the repository.
2. Check the latest commit/PR state and current phase.
3. Review the current phase's unresolved items and decisions.
4. Continue only the agreed scope; do not silently skip phases or change approved decisions.
5. Update this document when a decision is made, a phase changes, or a task is completed.
6. Report clearly what is complete, what remains, and the next specific step.

## 10. Current next step

Continue Phase 1: inspect the supplied prototype in detail and compare its section content, contact information, article list, imagery, navigation, and booking behavior against the current website repository. Produce a concise gap/issue list before selecting the implementation architecture. No mobile implementation or publication is authorized by this planning document alone.
