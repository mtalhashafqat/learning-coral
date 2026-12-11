# Design system

The web app and the marketing site share one design system: [shadcn/ui](https://ui.shadcn.com)
on the default **zinc** theme (black and white), with light and dark modes.

- **Where it lives:** `packages/ui` (`@lc/ui`). Design tokens (colours, radius, fonts) are CSS
  variables in `packages/ui/src/styles/globals.css`; components are in `packages/ui/src/components`.
- **Style:** `radix-nova` on Radix UI primitives, Lucide icons, Geist font (self-hosted by
  `next/font`, so no request goes to Google).
- **Themes:** `ThemeProvider` (next-themes) follows the system setting; an explicit choice is
  kept in `localStorage` only.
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
- Keep accessibility: every input has a label (`FieldLabel`), dialogs have a title, and no
  single-key keyboard shortcuts.
