# CalmMeter — Development Notes

Technical notes for CalmMeter (v1.0.0, shadcn/ui). The public README.md
is a teacher-facing guide; this file keeps the build details.

CalmMeter follows the design of ClassTimer+ (the first app in the
Teacher Tools family and Ray's settled design reference) and was copied
from the ClassTimer+ shadcn project at v2.1.6 — the family's one-screen
template, so the body scroll lock in `src/index.css` stays in place for
this app. Like every app since 2026-12-07, the card header has **no
title/description block**: the header row holds only the how-to and
fullscreen icon buttons, right-aligned.

**Icon:** the black & white Teacher Tools icon set lives in `../icons-bw/`.
CalmMeter uses the `audio-lines` icon as `public/icon.svg` — its favicon
only; there is no brand mark on the page (same rule as the other apps).

## Stack

- React 19 + Vite 8 + TypeScript
- Tailwind CSS **v4** (via `@tailwindcss/vite`)
- shadcn/ui — `radix-nova` style, `neutral` base colour, CSS variables,
  `lucide` icons (see `components.json`)
- lucide-react icons

All of `src/components/ui/` is the official shadcn component set, used
**verbatim, unmodified**. `select.tsx` was copied unchanged from the
FairPick project and `slider.tsx` added in the same official form; no
component source was hand-written or altered.

## shadcn/ui components used

- **Button** — Start listening / Stop, Start challenge / Stop
  challenge, fullscreen, how-to trigger, footer portfolio link
  (`asChild`)
- **Card** (`CardHeader`, `CardContent`, `CardFooter`) — the one-screen
  panel holding the stage, controls and challenge
- **Badge** — "Teacher Tools" eyebrow
- **Slider** — the sensitivity control (0.5×–3× in 0.1 steps)
- **Select** (`SelectTrigger`, `SelectValue`, `SelectContent`,
  `SelectItem`) — the challenge line and duration choosers
- **Progress** — the Calm Challenge progress bar
- **Label** — the Sensitivity, Stay under and For field labels
- **Dialog** (`DialogTrigger`, `DialogContent`, `DialogHeader`,
  `DialogTitle`, `DialogDescription`) — How to use
- **Tooltip** (`TooltipProvider`, `Tooltip`, `TooltipTrigger`,
  `TooltipContent`) — fullscreen button tooltip
- **Kbd** — the keyboard hints in the card footer and the How to use
  dialog
- **Separator** — dividers inside the card and the How to use dialog
- **Sonner** (`Toaster`, mounted bottom-right) — disappearing alert
  toasts: microphone blocked (error, 8s), challenge restarted by a
  loud moment (warning, 6s), challenge complete (success, 5s).
  Routine events (listening started/stopped, zone changes) are never
  toasted; screen-reader announcements still use the sr-only
  aria-live region
- Installed with the template set but not used by CalmMeter:
  ButtonGroup, Input, Switch, Toggle, ToggleGroup

Layout is Tailwind utility classes only, mirroring ClassTimer+: the
page shell is `h-svh` with the card filling the viewport height; the
stage takes the flexible space (`flex-1 min-h-0`) and the controls
and Calm Challenge section are fixed-height blocks under it, so
state changes never move the layout. (v1.0.2 removed the old
reserved feedback line; its space went to the stage and alerts moved
to Sonner toasts.) There is no custom colour
palette beyond the zone tints (emerald / amber / red at low opacity)
and no glassmorphism: `src/index.css` is the shadcn-generated theme
file (Geist font as shipped by the preset), unchanged from the
template.

## How the level is measured

- Pressing Start listening calls `getUserMedia({ audio: true })` and
  creates the `AudioContext` inside that user gesture. The graph is
  `MediaStreamSource → AnalyserNode` (fftSize 2048) — the analyser is
  **never connected to the destination**, so there is no echo and
  nothing is recorded.
- A `requestAnimationFrame` loop reads the time-domain data, computes
  RMS, scales it by the sensitivity multiplier, and smooths it
  (lerp 0.25 rising, 0.08 falling) into a level of 0–100%.
- The ball's position is written directly to its DOM node each frame
  (bottom % = 10 + level × 0.68, resting on the floor line); React
  state for the zone and the rounded percentage only updates when
  those values change. Zones: under 40 Calm, 40–70 Lively, over 70
  Too loud — the status word, ball colour and tab title follow the
  zone.
- Stop (or unmount) cancels the loop, stops every media track and
  closes the AudioContext. If the microphone is blocked or missing,
  an error toast explains how to allow it and the app stays stopped.
- `prefers-reduced-motion`: the ball's movement transition is removed;
  the ball still tracks the level.

## Calm Challenge rules

- Settings: line "Calm only" (40) or "Calm + a little lively" (70);
  duration 1, 2, 3, 5 or 10 minutes (default 3). The Start challenge
  button is disabled unless listening; stopping listening stops the
  challenge too.
- While running, a dashed line is drawn across the stage at the
  challenge line's height, and the readout counts the time stayed
  under it ("1:24 of 3:00") with a slim progress bar.
- Time only counts while the level is at or under the line. Time over
  the line accumulates separately: under 1 second in total is forgiven
  (and it decays while the room is calm again); at 1 second the
  elapsed time resets to 0 and a warning toast says so.
- Reaching the goal ends the challenge: the status line shows
  "Challenge complete!" with a trophy icon, the win chime plays (the
  ClassTimer+ WebAudio helper), and a screen-reader announcement
  fires.

## Behaviour notes

- **Storage keys** — `calmmeter_sensitivity` (the multiplier as a
  plain number string, e.g. "1.5") in localStorage is the ONLY thing
  persisted. Challenge settings and state are never persisted.
- **Keyboard** — `Space` start/stop listening, `F` fullscreen; inert
  while typing in a field, while a dialog is open, or when Space
  would re-trigger a focused button, combobox or the slider.
- **Tab title** — "Teacher Tools: CalmMeter" when idle; while
  listening it follows the zone ("CalmMeter | Calm" etc.), updating
  on zone changes only.
- Screen-reader `aria-live` announcements on listening started /
  stopped, challenge started, challenge reset and challenge complete
  only — never on zone changes.
- Fullscreen button and a How to use dialog (which carries the
  privacy line, as does the controls area); footer "© 2026 Ray
  Joshua. All rights reserved." linking to the portfolio.

## Run and build

```bash
npm install
npm run dev      # local development
npm run build    # type-check (tsc -b) + production build into dist/
npm run preview  # preview the production build
```

Note: the app needs a microphone and a secure (https) page to listen;
on a machine with no microphone only the pre-start state can be
exercised.

## Cloudflare Pages settings (for the deploy)

- Framework preset: None
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: blank
- Environment variable: `NODE_VERSION=22`
- No server functions are needed — the output is fully static.

## Version

v1.0.2 — see `CHANGELOG.md`.
