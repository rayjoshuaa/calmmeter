# 🔊 CalmMeter

**The friendly classroom noise meter — your class can *see* its volume.**

A big friendly ball bounces higher as the classroom gets louder, drifting through three colour zones: calm green, lively amber, too-loud red. Add the **Calm Challenge** — keep the ball under the line for 3 minutes and the class wins — and "quiet down" stops being the teacher's job. The meter does it.

🔗 **Live:** https://calmmeter.pages.dev *(link goes live on deployment)*

## Why it's different

- **A visual the whole class understands** — no numbers to argue with, just a ball and three zones
- **Calm Challenge mode** — set a noise line and a duration (1–10 min); the class wins by staying under it. Brief cheers under one second are forgiven; a genuinely loud moment restarts the timer
- **Adjustable sensitivity** — tune it once for your room and microphone; it remembers your setting
- **Total privacy** — sound is measured live on the device. **Nothing is recorded, stored, or sent anywhere**, ever
- **No sign-up, no ads** — one HTML file; just needs microphone permission and an https page

## How teachers use it

1. Open CalmMeter on the classroom computer, press **Start listening**, allow the microphone
2. Go fullscreen and let the class watch the ball during group work
3. For quiet-work time, start a Calm Challenge: "Under the line for 3 minutes — go!"

Perfect for group work, independent reading, library time, and exam conditions.

## Tech

One self-contained `index.html` (HTML + CSS + vanilla JS, Web Audio API `AnalyserNode` for live level measurement). No build step, no dependencies. Hosted on Cloudflare Pages.

## Part of a teacher-tools family

Built by [Ray Joshua](https://rayjoshuaa-portfolio.pages.dev) — ICT & Robotics Educator, Bangkok. Sibling tools: ClassTimer+, FairPick, GroupGrid, TeamPoints and more.
