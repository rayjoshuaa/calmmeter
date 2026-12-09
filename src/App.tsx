import { useCallback, useEffect, useRef, useState } from "react"
import { Info, Maximize, Mic, Square, Trophy } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Kbd } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// The ball rests with its bottom edge on the floor line, FLOOR % up the
// stage, and can rise TRAVEL of the stage height on top of that.
const FLOOR = 0
const TRAVEL = 0.8
const SENS_KEY = "calmmeter_sensitivity"

type Zone = "calm" | "lively" | "loud"

function zoneOf(pct: number): Zone {
  return pct < 40 ? "calm" : pct <= 70 ? "lively" : "loud"
}

const ZONE_WORD: Record<Zone, string> = {
  calm: "Calm",
  lively: "Lively",
  loud: "Too loud",
}
const ZONE_TEXT: Record<Zone, string> = {
  calm: "text-emerald-600",
  lively: "text-amber-600",
  loud: "text-red-600",
}
const ZONE_BALL: Record<Zone, string> = {
  calm: "bg-emerald-500",
  lively: "bg-amber-500",
  loud: "bg-red-500",
}

function fmtClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

function initialSensitivity() {
  try {
    const saved = parseFloat(localStorage.getItem(SENS_KEY) || "")
    if (saved >= 0.5 && saved <= 3) return saved
  } catch {
    /* storage unavailable */
  }
  return 1.5
}

interface ChallengeState {
  active: boolean
  line: number
  totalMs: number
  elapsedMs: number
  overMs: number
  lastTs: number
  lastShownTick: number
}

const IDLE_CHALLENGE: ChallengeState = {
  active: false,
  line: 40,
  totalMs: 180000,
  elapsedMs: 0,
  overMs: 0,
  lastTs: 0,
  lastShownTick: -1,
}

export default function App() {
  const [listening, setListening] = useState(false)
  const [zone, setZone] = useState<Zone>("calm")
  const [levelPct, setLevelPct] = useState(0)
  const [sens, setSens] = useState<number>(initialSensitivity)
  const [feedback, setFeedback] = useState("")
  const [announce, setAnnounce] = useState("")
  const [lineSel, setLineSel] = useState("40")
  const [durSel, setDurSel] = useState("3")
  const [challengeRunning, setChallengeRunning] = useState(false)
  const [challengeComplete, setChallengeComplete] = useState(false)
  const [challengeLine, setChallengeLine] = useState(40)
  const [challengeTotalMs, setChallengeTotalMs] = useState(180000)
  const [challengeElapsedMs, setChallengeElapsedMs] = useState(0)
  const [challengePct, setChallengePct] = useState(0)
  const [reducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )

  const streamRef = useRef<MediaStream | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const dataRef = useRef<Uint8Array<ArrayBuffer> | null>(null)
  const rafRef = useRef<number | null>(null)
  const levelRef = useRef(0)
  const sensRef = useRef(sens)
  const listeningRef = useRef(false)
  const ballRef = useRef<HTMLDivElement>(null)
  const lastPctRef = useRef(0)
  const lastZoneRef = useRef<Zone>("calm")
  const challengeRef = useRef<ChallengeState>({ ...IDLE_CHALLENGE })
  const chimeCtxRef = useRef<AudioContext | null>(null)
  sensRef.current = sens

  // Win chime — the same WebAudio helper as ClassTimer+.
  const chime = useCallback(() => {
    try {
      chimeCtxRef.current =
        chimeCtxRef.current ||
        new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext)()
      const ctx = chimeCtxRef.current
      if (ctx.state === "suspended") void ctx.resume()
      ;[523.25, 659.25, 783.99].forEach((freq, i) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = "sine"
        o.frequency.value = freq
        const t = ctx.currentTime + i * 0.22
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(t)
        o.stop(t + 1)
      })
    } catch {
      /* audio unavailable */
    }
  }, [])

  const loop = useCallback(() => {
    const analyser = analyserRef.current
    const data = dataRef.current
    if (!analyser || !data || !listeningRef.current) return
    analyser.getByteTimeDomainData(data)
    let sum = 0
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128
      sum += v * v
    }
    const rms = Math.sqrt(sum / data.length)
    const raw = Math.min(1, rms * sensRef.current)
    const cur = levelRef.current
    // Rise fast, fall gently, so the ball feels alive but not jittery.
    const next = raw > cur ? cur + (raw - cur) * 0.25 : cur + (raw - cur) * 0.08
    levelRef.current = next
    const pct = next * 100
    if (ballRef.current) {
      ballRef.current.style.bottom = `${FLOOR + pct * TRAVEL}%`
    }
    const rounded = Math.round(pct)
    if (rounded !== lastPctRef.current) {
      lastPctRef.current = rounded
      setLevelPct(rounded)
    }
    const z = zoneOf(pct)
    if (z !== lastZoneRef.current) {
      lastZoneRef.current = z
      setZone(z)
    }

    const ch = challengeRef.current
    if (ch.active) {
      const now = performance.now()
      const dt = Math.min(250, now - ch.lastTs)
      ch.lastTs = now
      if (pct > ch.line) {
        ch.overMs += dt
        if (ch.overMs >= 1000) {
          // A sustained breach restarts the challenge; briefer
          // excursions are forgiven (overMs also decays below).
          ch.elapsedMs = 0
          ch.overMs = 0
          setFeedback("Too loud for too long — the challenge restarts.")
          setAnnounce("Challenge reset — too loud for too long")
        }
      } else {
        ch.overMs = Math.max(0, ch.overMs - dt)
        ch.elapsedMs += dt
      }
      if (ch.elapsedMs >= ch.totalMs) {
        ch.active = false
        setChallengeRunning(false)
        setChallengeComplete(true)
        setChallengeElapsedMs(ch.totalMs)
        setChallengePct(100)
        setAnnounce("Challenge complete!")
        chime()
      } else {
        const tick = Math.floor(ch.elapsedMs / 250)
        if (tick !== ch.lastShownTick) {
          ch.lastShownTick = tick
          setChallengeElapsedMs(ch.elapsedMs)
          setChallengePct((ch.elapsedMs / ch.totalMs) * 100)
        }
      }
    }

    rafRef.current = requestAnimationFrame(loop)
  }, [chime])

  const teardownAudio = useCallback(() => {
    listeningRef.current = false
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (ctxRef.current) void ctxRef.current.close()
    ctxRef.current = null
    analyserRef.current = null
    dataRef.current = null
    levelRef.current = 0
  }, [])

  const resetChallengeDisplay = useCallback(() => {
    challengeRef.current = { ...IDLE_CHALLENGE }
    setChallengeRunning(false)
    setChallengeComplete(false)
    setChallengeElapsedMs(0)
    setChallengePct(0)
  }, [])

  const startListening = useCallback(async () => {
    if (listeningRef.current) return
    setFeedback("")
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setFeedback(
        "This browser cannot use a microphone here. CalmMeter needs a secure (https) page and a browser with microphone support."
      )
      return
    }
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setFeedback(
        "Microphone blocked — allow mic access in the browser, then press Start listening again."
      )
      return
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      const ctx = new Ctx()
      const src = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      // Analyser only — the mic is never connected to the speakers,
      // so there is no echo, and nothing is recorded.
      src.connect(analyser)
      streamRef.current = stream
      ctxRef.current = ctx
      analyserRef.current = analyser
      dataRef.current = new Uint8Array(analyser.fftSize)
      levelRef.current = 0
      lastPctRef.current = 0
      lastZoneRef.current = "calm"
      listeningRef.current = true
      setListening(true)
      setZone("calm")
      setLevelPct(0)
      setAnnounce("Listening started")
      rafRef.current = requestAnimationFrame(loop)
    } catch {
      stream.getTracks().forEach((t) => t.stop())
      setFeedback(
        "Microphone blocked — allow mic access in the browser, then press Start listening again."
      )
    }
  }, [loop])

  const stopListening = useCallback(() => {
    if (!listeningRef.current) return
    teardownAudio()
    resetChallengeDisplay()
    setListening(false)
    setZone("calm")
    setLevelPct(0)
    lastPctRef.current = 0
    lastZoneRef.current = "calm"
    if (ballRef.current) ballRef.current.style.bottom = `${FLOOR}%`
    setAnnounce("Listening stopped")
  }, [teardownAudio, resetChallengeDisplay])

  const toggleListening = useCallback(() => {
    if (listeningRef.current) stopListening()
    else void startListening()
  }, [startListening, stopListening])

  const startChallenge = useCallback(() => {
    if (!listeningRef.current) return
    const line = parseInt(lineSel, 10)
    const totalMs = parseInt(durSel, 10) * 60000
    challengeRef.current = {
      active: true,
      line,
      totalMs,
      elapsedMs: 0,
      overMs: 0,
      lastTs: performance.now(),
      lastShownTick: -1,
    }
    setChallengeLine(line)
    setChallengeTotalMs(totalMs)
    setChallengeComplete(false)
    setChallengeRunning(true)
    setChallengeElapsedMs(0)
    setChallengePct(0)
    setFeedback("")
    setAnnounce("Challenge started")
  }, [lineSel, durSel])

  const stopChallenge = useCallback(() => {
    resetChallengeDisplay()
  }, [resetChallengeDisplay])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (document.documentElement.requestFullscreen)
      void document.documentElement.requestFullscreen()
  }, [])

  const onSensChange = useCallback((values: number[]) => {
    const v = Math.round(values[0]) / 10
    sensRef.current = v
    setSens(v)
    try {
      localStorage.setItem(SENS_KEY, String(v))
    } catch {
      /* storage unavailable */
    }
  }, [])

  // Keyboard shortcuts — family guards: inert while typing in a field,
  // while a dialog is open, or when Space would re-trigger a focused
  // button, combobox or the slider.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT"
      )
        return
      if (target.closest && target.closest('[role="dialog"]')) return
      if (e.code === "Space") {
        if (
          target.closest &&
          (target.closest("button") ||
            target.closest('[role="combobox"]') ||
            target.closest('[role="slider"]'))
        )
          return
        e.preventDefault()
        toggleListening()
      } else if (e.key === "f" || e.key === "F") {
        if (target.closest && target.closest('[role="combobox"]')) return
        toggleFullscreen()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [toggleListening, toggleFullscreen])

  // Full cleanup on unmount — no state updates, refs only.
  useEffect(() => teardownAudio, [teardownAudio])

  useEffect(() => {
    document.title = listening
      ? `CalmMeter | ${ZONE_WORD[zone]}`
      : "Teacher Tools: CalmMeter"
  }, [listening, zone])

  const statusWord = listening ? ZONE_WORD[zone] : "Ready"
  const statusColor = listening ? ZONE_TEXT[zone] : "text-foreground"
  const ballColor = listening ? ZONE_BALL[zone] : "bg-emerald-500"

  return (
    <TooltipProvider>
      <div className="flex h-svh flex-col items-center overflow-hidden bg-background px-4 py-3 text-foreground">
        <header className="flex w-full max-w-4xl shrink-0 flex-col items-center gap-1 text-center">
          <Badge variant="secondary">Teacher Tools</Badge>
          <h1 className="text-2xl font-bold tracking-tight">CalmMeter</h1>
          <p className="max-w-xl text-xs text-muted-foreground [@media(max-height:760px)]:hidden">
            A friendly noise meter — your class can see its volume. Nothing is
            recorded.
          </p>
        </header>

        <main className="flex w-full min-h-0 flex-1 justify-center pt-3">
          <Card className="flex h-full w-full max-w-4xl flex-col gap-2 py-3">
            <CardHeader>
              <div className="flex items-start justify-end gap-4">
                <div className="flex items-center gap-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="icon" aria-label="How to use CalmMeter">
                        <Info />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>How to use</DialogTitle>
                        <DialogDescription>
                          CalmMeter in four steps.
                        </DialogDescription>
                      </DialogHeader>
                      <ol className="list-decimal space-y-2 pl-5 text-sm">
                        <li>
                          Press Start listening and allow the microphone when
                          the browser asks.
                        </li>
                        <li>
                          Put CalmMeter fullscreen where the whole class can
                          see the ball.
                        </li>
                        <li>
                          Keep the ball in the green to stay calm — it rises
                          as the room gets louder.
                        </li>
                        <li>
                          For quiet time, start a Calm Challenge and keep the
                          ball under the line until the time runs out.
                        </li>
                      </ol>
                      <Separator />
                      <p className="text-sm text-muted-foreground">
                        Sound is measured live on this device. Nothing is
                        recorded, stored, or sent anywhere.
                      </p>
                      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-2">
                          <Kbd>Space</Kbd> Start / stop listening
                        </span>
                        <span className="flex items-center gap-2">
                          <Kbd>F</Kbd> Fullscreen
                        </span>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={toggleFullscreen}
                        aria-label="Fullscreen"
                      >
                        <Maximize />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Fullscreen</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
              {/* The stage */}
              <div
                className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-xl border"
                aria-label="Noise visualiser"
              >
                <div className="relative min-h-0 flex-1">
                <div className="absolute inset-x-0 top-0 h-[30%] bg-red-500/[0.07]" />
                <div className="absolute inset-x-0 top-[30%] h-[30%] bg-amber-500/[0.07]" />
                <div className="absolute inset-x-0 top-[60%] h-[40%] bg-emerald-500/[0.07]" />
                <span className="absolute top-[8%] right-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                  Too loud
                </span>
                <span className="absolute top-[38%] right-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                  Lively
                </span>
                <span className="absolute top-[66%] right-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                  Calm
                </span>

                <p
                  className={`absolute inset-x-0 top-4 text-center text-[clamp(1.25rem,5vmin,2.75rem)] leading-none font-bold tracking-tight transition-colors duration-300 ${statusColor}`}
                >
                  {statusWord}
                </p>

                {challengeRunning && (
                  <div
                    className="absolute inset-x-0 border-t-2 border-dashed border-foreground/50"
                    style={{ bottom: `${FLOOR + challengeLine * TRAVEL}%` }}
                  >
                    <span className="absolute top-0 right-3 -translate-y-1/2 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                      Challenge line
                    </span>
                  </div>
                )}

                <div
                  ref={ballRef}
                  className={`absolute left-1/2 aspect-square h-[20%] max-h-24 min-h-6 -translate-x-1/2 rounded-full shadow-md ${ballColor} ${
                    reducedMotion ? "" : "transition-[bottom] duration-150 ease-out"
                  }`}
                  style={{ bottom: `${FLOOR}%` }}
                >
                  <div className="absolute top-[18%] left-[22%] size-[22%] rounded-full bg-white/50" />
                </div>

                </div>

                <div className="flex h-10 shrink-0 items-center border-t-2 border-foreground/25 bg-emerald-500/[0.07] px-4">
                  <p className="text-sm font-medium text-muted-foreground">
                    Noise level: {listening ? `${levelPct}%` : "—"}
                  </p>
                </div>
              </div>

              <div className="sr-only" aria-live="polite">
                {announce}
              </div>

              {/* Controls */}
              <div className="flex w-full shrink-0 flex-wrap items-end justify-center gap-x-10 gap-y-3">
                <Button size="lg" className="w-44" onClick={toggleListening}>
                  {listening ? <Square /> : <Mic />}
                  {listening ? "Stop" : "Start listening"}
                </Button>
                <div className="flex w-64 flex-col gap-1.5">
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="sensitivity" className="text-base font-semibold text-foreground">
                      Sensitivity
                    </Label>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {sens.toFixed(1)}×
                    </span>
                  </div>
                  <Slider
                    id="sensitivity"
                    min={5}
                    max={30}
                    step={1}
                    value={[Math.round(sens * 10)]}
                    onValueChange={onSensChange}
                    aria-label="Sensitivity"
                  />
                  <p className="text-xs text-muted-foreground max-sm:hidden [@media(max-height:760px)]:hidden">
                    Turn up if your room sounds quiet to the meter.
                  </p>
                </div>
              </div>

              <p className="w-full shrink-0 text-center text-xs text-muted-foreground">
                Sound is measured live on this device. Nothing is recorded,
                stored, or sent anywhere.
              </p>

              <p className="flex min-h-5 w-full shrink-0 items-center justify-center text-center text-sm text-muted-foreground">
                {feedback || "\u00A0"}
              </p>

              <Separator />

              {/* Calm Challenge */}
              <div className="flex w-full shrink-0 flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-base font-semibold">Calm Challenge</h2>
                  <p className="text-sm text-muted-foreground max-sm:hidden [@media(max-height:760px)]:hidden">
                    Stay under the line until the time is up and the class
                    wins. A loud moment lasting a second or more restarts the
                    timer — short cheers are forgiven.
                  </p>
                </div>

                <div className="flex flex-wrap items-end justify-center gap-3">
                  <div className="flex flex-col items-start gap-1.5">
                    <Label htmlFor="challenge-line">Stay under</Label>
                    <Select
                      value={lineSel}
                      onValueChange={setLineSel}
                      disabled={challengeRunning}
                    >
                      <SelectTrigger id="challenge-line" className="w-56">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="40">Calm only</SelectItem>
                        <SelectItem value="70">
                          Calm + a little lively
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col items-start gap-1.5">
                    <Label htmlFor="challenge-duration">For</Label>
                    <Select
                      value={durSel}
                      onValueChange={setDurSel}
                      disabled={challengeRunning}
                    >
                      <SelectTrigger id="challenge-duration" className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 minute</SelectItem>
                        <SelectItem value="2">2 minutes</SelectItem>
                        <SelectItem value="3">3 minutes</SelectItem>
                        <SelectItem value="5">5 minutes</SelectItem>
                        <SelectItem value="10">10 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {challengeRunning ? (
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-40"
                      onClick={stopChallenge}
                    >
                      Stop challenge
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      className="w-40"
                      onClick={startChallenge}
                      disabled={!listening}
                    >
                      Start challenge
                    </Button>
                  )}
                </div>

                <p className="flex min-h-5 items-center justify-center text-center text-sm font-medium">
                  {challengeComplete ? (
                    <span className="flex items-center gap-2">
                      <Trophy className="size-4" /> Challenge complete!
                    </span>
                  ) : challengeRunning ? (
                    <span className="tabular-nums">
                      {fmtClock(challengeElapsedMs)} of{" "}
                      {fmtClock(challengeTotalMs)}
                    </span>
                  ) : (
                    "\u00A0"
                  )}
                </p>

                <Progress
                  value={challengePct}
                  className="h-2 w-full"
                  aria-label="Challenge progress"
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col items-center gap-3 [@media(max-height:560px)]:hidden">
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Kbd>Space</Kbd> Start / stop listening
                </span>
                <span className="flex items-center gap-1.5">
                  <Kbd>F</Kbd> Fullscreen
                </span>
              </div>
            </CardFooter>
          </Card>
        </main>

        <footer className="shrink-0 pt-3 text-center text-xs text-muted-foreground [@media(max-height:560px)]:hidden">
          © 2026{" "}
          <Button variant="link" size="sm" className="h-auto p-0 text-xs" asChild>
            <a href="https://rayjoshuaa-portfolio.pages.dev" target="_blank" rel="noopener noreferrer">
              Ray Joshua
            </a>
          </Button>
          . All rights reserved.
        </footer>
      </div>
    </TooltipProvider>
  )
}
