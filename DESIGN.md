---
version: alpha
name: "Quizzer"
description: "A focused competitive-exam practice workspace with serious academic content inside calm, lightly tactile glass surfaces."
colors:
  primary: "#2F6BFF"
  background: "#F7F5F1"
  surface: "#FFFFFF"
  text: "#1A1F26"
  muted: "#5B6675"
  border: "#E1E6EE"
  success: "#12A150"
  warning: "#E08A00"
  danger: "#DB3A3F"
  verbal: "#6E2E36"
  quant: "#2A5A44"
  logical-reasoning: "#8C5A1E"
typography:
  sans:
    fontFamily: '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
  mono:
    fontFamily: '"IBM Plex Mono", "IBM Plex Sans", ui-monospace, monospace'
  math:
    fontFamily: '"Source Serif 4", Georgia, serif'
rounded:
  DEFAULT: "0.75rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  pill: "999px"
spacing:
  compact: "0.5rem"
  control: "0.75rem"
  card: "1.25rem"
  section: "2rem"
  page-max: "75rem"
components:
  button: {}
  card: {}
  exam-selector: {}
  exam-card: {}
  admin-workspace: {}
  superadmin-console: {}
  access-card: {}
  navigation: {}
  field: {}
  dialog: {}
  table: {}
---

# Quizzer Design System

## Overview

### Creative North Star

Quizzer should feel like a well-kept preparation desk: translucent index cards, precise marginal labels, tabular numbers, and one coloured index spine that tells a student which body of work they are holding. The interface is composed and encouraging, but the exam content remains the centre of attention.

### Product context and register

- **Audience and primary job:** Students preparing for competitive exams on phones, plus administrators managing question banks and quiz schedules on desktop.
- **Target market and evidence:** India-first competitive-exam preparation, established by `JOURNEYS.md`, the Asia/Kolkata time contract, and current CAT workflows. GMAT is an international exam surfaced in the same English-language product.
- **Locales and language policy:** English (`en-IN`) only today. Dates use Asia/Kolkata where the product contract requires it.
- **Usage scene:** Frequent mobile study and high-focus timed runs; dense operational work in the desktop admin console.
- **Register:** Product. Task clarity and familiar controls lead; expression is concentrated in the ambient glass backdrop and exam/section identity.
- **Memorable signature:** Coloured academic index spines and compact monograms identify exam workspaces without changing the shared shell.
- **Restraint:** Live quiz controls, results, forms, and tables remain quiet, stable, and unambiguous.
- **Anti-references:** Not a neon gaming dashboard, a coaching-centre poster, or a separate microsite for every exam. Avoid motivational decoration that competes with questions or scores.
- **Token ownership/runtime mapping:** This document mirrors the established canonical runtime tokens in `web/src/styles/tokens.css`, which are sourced from `design-system/tokens/*.css`. Shared recipes live in `web/src/styles/components.css`; production-only composition lives in `web/src/styles/app.css`. Runtime CSS remains the source of truth.

## Colors

The light-only palette uses cool neutral text over a warm ambient base. Blue is reserved for brand actions and focus. Burgundy, forest, and ochre carry section or exam identity; they never replace semantic success, warning, or danger. Glass surfaces use the existing translucent recipes, and all interactive focus uses the canonical blue-and-white focus ring. High-contrast mode retains system-operable controls and scrollbars.

## Typography

IBM Plex Sans is the interface voice: compact, legible, and credible at phone sizes. IBM Plex Mono distinguishes timers, ranks, room codes, and changing values. Source Serif 4 is reserved for mathematical or question content where a text face improves reading. Headings use sentence case, labels stay short, and tabular numerals are mandatory for scores and time.

## Layout

Student screens begin at 375px with 16px gutters, 44px minimum targets, a sticky glass header, and a bottom navigation that moves into the top bar at 900px. Admin pages use the same tokens at higher density with a persistent sidebar on desktop. Main content is fluid up to 1200px. Cards use a 20px internal rhythm; sections use 32px. Async and empty states preserve the surrounding footprint.

## Elevation & Depth

Ambient gradients make translucent surfaces legible. Cards use one restrained glass recipe with a hairline rim and low elevation; nested panels become more opaque instead of accumulating blur. Sticky navigation and dialogs may rise above content. Dense reading, tables, and long question content favour opaque surfaces over stronger blur.

## Shapes

Controls and nested panels use 12px radii, primary cards use 16px, and chips use pills. Circular shapes are reserved for avatars, status dots, and compact seals. The multi-exam selector adds a narrow coloured inline spine as a meaningful workspace marker, not decoration.

## Components

### Foundational visual states

Interactive components provide default, hover, visible keyboard focus, pressed, disabled, and busy states. Selected state pairs colour with text or shape. Loading uses the existing stable skeleton card; error and empty states use the shared illustrated state component.

### Buttons and actions

Solid blue is the single primary action. Secondary glass buttons support switching and navigation; ghost links stay tertiary. Destructive red is isolated from safe actions. Busy labels preserve button dimensions and duplicate activation is disabled.

### Navigation and data display

Home, history, and leaderboards retain the same routes, vocabulary, features, and shell across exams. Exam selection is deliberately infrequent: students choose after sign-in and change it later from Profile, rather than from the global header. The chooser stays concise and does not explain subjects or programmes. Exam cards use the canonical glass surface plus the coloured index spine.

Administrative navigation has two explicit contexts. An exam admin enters a focused workspace whose bank, quizzes, schedules, templates, and reports inherit the account's active exam and assigned subjects. The superadmin console is a separate account-management surface for promotions and blocking; its people controls never appear in an ordinary admin workspace.

### Forms and overlays

Fields use real labels, 44px minimum height, application-owned validation, and the canonical focus ring. Dialogs own focus and recovery; browser alert, confirm, and prompt are not product UI.

### Iconography

The current product uses restrained geometric glyphs and friendly state illustrations. Icons supplement labels rather than replacing them unless the control has an explicit accessible name.

### Motion

Motion is short and stateful: 80ms press, 120ms hover, and 180–260ms content transitions. Timers remain linear. Reduced-motion preferences remove decorative transitions and retain textual state signals.

### Content and data visualization

Copy is direct, calm, and student-facing. It names each exam's official subject language rather than forcing CAT terms onto other programmes. Unavailable programmes say they are being prepared; they never imply that CAT data belongs to another exam.

## Do's and Don'ts

- **Do:** Keep every exam inside one recognisable Quizzer shell and component system.
- **Do:** Use exact exam-specific subject names and keep histories and rankings separate.
- **Don't:** Invent live quiz content, scores, or availability for a programme whose bank is not published.
- **Don't:** introduce one-off colours, hidden scrollbars, or hover-only controls to distinguish exams.
