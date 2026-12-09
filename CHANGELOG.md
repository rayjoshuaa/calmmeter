# Changelog

## v1.0.3 — standard spacing pass

- Spacing now follows the family standard everywhere: a control and
  its label sit 8px apart, separate groups on a row sit 24px apart.
- The Start listening button and the Sensitivity control are 24px
  apart (was 40px); the Sensitivity label sits 8px above its slider
  (was 6px).
- In Calm Challenge, the labels sit 8px above their dropdowns (was
  6px) and the dropdowns and the Start button sit 24px apart (was
  12px). The keyboard hints in the footer use the same 8px / 24px
  spacing.
- Nothing else changes.

## v1.0.2 — toasts for alerts

- Alerts now appear as small pop-up messages in the bottom-right
  corner that disappear on their own (Sonner), instead of the old
  feedback line under the controls: microphone blocked, challenge
  restarted by a loud moment, and challenge complete.
- The freed space goes to the stage. Nothing else changes.

## v1.0.1 — spacing and fit fixes

- Clear space between the "Noise level" readout and the floor line.
- The footer and keyboard hints now stay visible on shorter windows
  (they were hiding too early, leaving a dead strip at the bottom).
- No other changes.

## v1.0.0 — first release

- The stage: a big friendly ball sits on a floor line and rises as the
  room gets louder, moving through three zones — Calm (under 40%),
  Lively (40–70%) and Too loud (over 70%) — with the status word and a
  noise level readout on the stage.
- Start listening / Stop button using the device microphone
  (getUserMedia + Web Audio AnalyserNode). Sound is measured live on
  the device; nothing is recorded, stored, or sent anywhere. A plain
  message explains what to do if microphone access is blocked.
- Sensitivity slider (0.5×–3×, default 1.5×), remembered in the
  browser (localStorage `calmmeter_sensitivity`) — the only thing the
  app saves.
- Calm Challenge: keep the ball under a line ("Calm only" or "Calm + a
  little lively") for 1, 2, 3, 5 or 10 minutes. A dashed challenge line
  appears on the stage, with a progress readout and bar. Loud moments
  under a second are forgiven; a second or more over the line restarts
  the timer. Finishing plays the win chime and shows "Challenge
  complete!".
- Keyboard: Space starts/stops listening, F fullscreen. Tab title
  follows the zone while listening. Screen-reader announcements for
  listening and challenge events.
- Built on the ClassTimer+ design template (shadcn/ui, neutral,
  Geist), one screen, no card title block.
