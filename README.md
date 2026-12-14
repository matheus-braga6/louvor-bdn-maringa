# Louvor · Bola de Neve Maringá

A web app (installable PWA) for the worship ministry of Bola de Neve Church in Maringá, Brazil.
It replaces spreadsheets and group chats with a single place for service schedules, band lineups,
studio bookings, announcements and live tools for musicians, serving about 60 members across
12 bands and teams.

> The interface is in Brazilian Portuguese, since that is what the ministry uses.

## Features

**For members (public, no login)**

- **Schedules calendar:** monthly calendar with color markers per band, hover preview and day
  details showing the full lineup (roles, band leader and music director). Includes accent-insensitive,
  multi-word name search ("matheus braga" finds the nickname "Braga") and a multi-select band filter
  that is remembered on the device.
- **Studio:** weekly agenda (morning / afternoon / evening) with the bands' fixed rehearsal slots.
  It resets to the default slots automatically every week.
- **Teams:** the current lineup of every band and team.
- **Announcements:** a board for leadership notices, with pinning and expiry dates.
- **Tools:**
  - **Worship Live:** continuous pads and click track for rehearsals and services, generated in
    real time with the Web Audio API. Forked from
    [worship-live-player](https://github.com/rafaelalmeidaoliver-hue/worship-live-player)
    (see [Credits](#credits)).
  - **Tuner:** chromatic tuner that uses the device microphone.

**For leadership (admin)**

- Schedule editor: events, times, responsible band, and per-event roster changes.
- Members, bands and roles, including a band leader and music director per band.
- Studio fixed slots and the moment of the weekly reset.
- Announcements.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router (data router, lazy routes) ·
TanStack Query · Supabase (Postgres, Auth, Row Level Security) · vite-plugin-pwa (Workbox) · Vercel

## Engineering highlights

- **Security through Postgres RLS.** Visitors get anonymous, read-only access limited by policies
  and column-level grants (members' contact details are never exposed). Admin access goes through
  an `is_admin()` security-definer function, and there is no public sign-up.
- **Schedule model.** Each event belongs to a band. Its roster is derived live from the band's
  current lineup, with an optional per-event override. The four main bands rotate weekly, computed
  from an anchor date.
- **Year-long schedule generator** (`scripts/generate-schedules.mjs`). It encodes the ministry's
  rules: nth-weekday services, special dates, and team rotations that skip specific events. The
  output is SQL that validates every referenced band, role and member before changing anything.
- **Weekly reset without a cron job.** A studio week is stored only when an admin edits and saves
  it; any other week falls back to the defaults. The reset moment is configurable.
- **Real-time audio engine (Worship Live, port of a third-party tool).** I ported it to TypeScript
  and React and kept the original audio behavior. A lookahead scheduler drives the click, and pads use
  additive synthesis with a convolution reverb. Click and pad can be routed to separate L/R outputs,
  and the Screen Wake Lock keeps the screen on. The engine is a framework-agnostic class that React
  reads through `useSyncExternalStore`, so audio keeps playing across page navigation.
- **Pitch detection.** The YIN algorithm with parabolic interpolation and median smoothing, accurate
  to under 0.1 cent from a bass low E (41 Hz) up to vocal range in synthetic tests.
- **Theming.** Dark (default) and light themes built on semantic CSS variables with Tailwind v4
  `@theme`, applied before the first paint so the page never flashes.
- **PWA.** Installable, with the tools available offline. Updates are prompt-based, so the app never
  reloads by itself in the middle of a service.

## Project structure

```
src/
  components/      shared UI (layout shell, buttons, forms, modal...)
  features/        one folder per domain: api.ts (TanStack Query hooks) + screens
    schedules/     calendar, roster model, weekly band rotation
    studio/        weekly agenda and reset logic
    worship-live/  audio engine + UI
    tuner/         pitch detection + UI
    ...            auth, members, ministry, teams, announcements, dashboard
  lib/             Supabase client, dates, theme, PWA helpers
supabase/
  migrations/      database schema, RLS policies and triggers (source of truth)
scripts/
  generate-schedules.mjs   yearly schedule generator
```

## Running locally

```bash
npm install
cp .env.example .env.local   # Supabase project URL + publishable key
npm run dev
```

The database schema lives in `supabase/migrations`.

## Credits

Built with the help of [Claude Code](https://claude.com/claude-code).

**Worship Live** is a fork of *Worship Live 1.0 RC8* by
[@rafaelalmeidaoliver-hue](https://github.com/rafaelalmeidaoliver-hue), a standalone HTML tool
([repository](https://github.com/rafaelalmeidaoliver-hue/worship-live-player) ·
[live version](https://rafaelalmeidaoliver-hue.github.io/worship-live-player/)). Its synthesis and
timing logic come from the original. This project ported it to TypeScript and React and gave it a
new interface integrated with the app.

The Bola de Neve name and logo belong to Bola de Neve Church and are used here for the
ministry's own app.
