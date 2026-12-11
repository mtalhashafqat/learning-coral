# Design system

The web app, the account app (id) and the marketing site share one design system:
[shadcn/ui](https://ui.shadcn.com) with our own brand tokens, two colour palettes (**Coral**, the
default, and **Zinc**), each in light and dark. The brand board with the reasoning:
<https://claude.ai/artifact/AWiKc2cC6MLrVbvSVe86Cj>.

- **Where it lives:** `packages/ui` (`@lc/ui`). Design tokens (colours, radius, fonts) are CSS
  variables in `packages/ui/src/styles/globals.css`; components are in `packages/ui/src/components`.
- **Style:** `radix-nova` on Radix UI primitives, Lucide icons.
- **Type:** Bricolage Grotesque for `h1`/`h2` and `font-heading` (display sizes only, 18px and up),
  Geist for everything else, Geist Mono (`font-mono`) for codes and IDs. All three are
  self-hosted by `next/font`, so no request goes to Google. Each app's root layout loads them as
  `--font-display`, `--font-sans` and `--font-mono`.
- **Palettes:** `data-palette="coral|zinc"` on `<html>`, set before paint by `PaletteScript`
  (`@lc/ui/components/palette-script`, top of `<body>` in each root layout) and changed with
  `usePalette()` (`@lc/ui/hooks/use-palette`). Coral pairs warm greys with a coral primary; Zinc
  is cool-grey monochrome. Extra tokens: `brand` (logo dot), `success`, `warning`, `info`.
  Coral is never used for errors: `destructive` is crimson.
- **Light/dark:** `ThemeProvider` (next-themes) follows the system setting. Both choices live in
  the theme menu (`ThemeToggle`) and are kept in `localStorage` only.
- **Logo:** `Wordmark` (`@lc/ui/components/wordmark`), "learning coral" in Bricolage Grotesque
  ExtraBold as outlines, with the o as a dot in `--brand`. Size it by height. App icon and
  favicon (the dot on a coral tile) are `icon.svg`, `apple-icon.png` and `favicon.ico` in each
  app's `src/app`.
- **Components so far:** button, input, label, field (form field), separator, card, dialog,
  sonner (toasts), alert, avatar, badge, dropdown-menu, skeleton, spinner.
- **Right-to-left ready:** `components.json` has `"rtl": true`, so the CLI writes logical classes
  (`ms-`, `pe-`, `text-start`) instead of `ml-`, `pr-`, `text-left`. Do the same in app code.

## Rules

- Use ready-made shadcn/ui components only. Don't build components from scratch.
- Add a component from an app folder, so it lands in the shared package:
  `cd apps/web && ../../packages/ui/node_modules/.bin/shadcn add <name>`.
- Import as `@lc/ui/components/<name>`. Use the theme's classes (`bg-background`,
  `text-muted-foreground`, …), never raw colours, so a future brand only changes the tokens.
- Every text/background pair in the tokens meets WCAG AA (4.5:1); keep it that way when
  changing them.
- Keep accessibility: every input has a label (`FieldLabel`), dialogs have a title, and no
  single-key keyboard shortcuts.
