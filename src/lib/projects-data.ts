import { projects as portfolioProjects } from "./site-data"

type ProjectMetric = {
  value: string
  label: string
}

export type ProjectEntry = {
  id: string
  title: string
  subtitle: string
  year: string
  role: string
  tags: string[]
  description: string
  overview: string
  challenge: string[]
  solution: string[]
  outcome: string[]
  bullets?: string[]
  metrics?: ProjectMetric[]
  gallery?: { src: string; alt: string; wide?: boolean }[]
  heroImage?: string
  heroAlt?: string
  /** shown next to the role, e.g. "In progress" */
  status?: string
  /** shown first on the projects list, in gold */
  featured?: boolean
  links?: { label: string; href: string }[]
  cta?: { label: string; href: string; description: string }
}

const simRacingProject = portfolioProjects[0]

const entries: ProjectEntry[] = [
  {
    id: "goodevening",
    title: "GoodEvening.tv",
    subtitle: "Browser-based teleprompter",
    year: "2026",
    role: "Founder",
    tags: ["TypeScript", "Web Audio API", "REST API", "Offline-First"],
    description:
      "A browser-based teleprompter with voice-synced scrolling, phone remote control, and no install required. Built for creators who got tired of desktop apps crashing mid-take.",
    overview:
      "GoodEvening.tv is a teleprompter that runs entirely in the browser — no downloads, no GPU requirements, no \"Getting Ready\" spinners. Paste a script, hit start, and the prompter follows your voice. It works on any screen, stores scripts locally, and connects to a phone remote via QR code.",
    challenge: [
      "Existing teleprompter software is either overbuilt desktop apps that crash at the worst possible moment, or flimsy web tools with laggy scrolling and no real features. Creators recording video need something that just works — reliably, on any device, with zero setup friction.",
      "The other gap is control. Most prompters require a second person or a dedicated hardware remote. Content creators working solo need a way to control the prompter from their phone without installing another app or pairing a Bluetooth device."
    ],
    solution: [
      "The prompter runs entirely in the browser with an offline-first architecture — scripts are stored locally with no cloud dependency. The editor preserves formatting from Google Docs pastes, so creators can write where they're comfortable and prompt where they need to.",
      "Voice sync uses the Web Audio API to follow speaking pace in real time: the script scrolls when you talk and pauses when you pause. No calibration, no training step. Full-screen mode includes a focus line, smooth scrolling, and mirror mode for beam-splitter teleprompter hardware.",
      "Phone remote control works through a QR code — scan it from any smartphone browser and you have play/pause/speed controls with no app install. For studio setups, a REST API enables Stream Deck integration and programmatic control."
    ],
    outcome: [
      "Live and in use by content creators, educators, and corporate video producers. The 30-second setup time and zero-install requirement eliminate the friction that makes other tools unreliable in production environments.",
      "Pro tier adds cloud sync with real-time script synchronization across devices and version history, while the free tier includes the full editor, voice sync, and phone remote — no feature gating on the core experience."
    ],
    cta: {
      label: "goodevening.tv",
      href: "https://goodevening.tv",
      description: "Try it free — no account required."
    },
    bullets: [
      "Voice-synced scrolling — follows your speaking pace, pauses when you pause.",
      "Phone remote via QR code — no app install, works in any mobile browser.",
      "Offline-first — scripts stored locally, no cloud dependency.",
      "Mirror mode for beam-splitter teleprompter hardware.",
      "REST API and Stream Deck integration for studio automation.",
      "30-second setup, zero install, works on any screen."
    ]
  },
  {
    id: "forge",
    title: "Forge",
    subtitle: "Indoor cycling trainer app, my first Rust project",
    year: "2026",
    role: "Creator",
    tags: ["Rust", "Tokio", "Bluetooth LE", "Axum", "SQLite", "Next.js"],
    description:
      "A self-hosted replacement for Zwift that I built to learn Rust: it connects to a smart trainer and heart-rate strap over Bluetooth, runs structured workouts in ERG mode, shows live power and analytics, and saves every ride.",
    overview:
      "I ride indoors all winter, and I wanted a trainer app that I owned instead of another monthly subscription. Forge was also my excuse to learn Rust properly: a real project with Bluetooth hardware, async networking, a database and a web UI, built from scratch.",
    challenge: [
      "Talking to a smart trainer means speaking Bluetooth FTMS directly: discovering devices, taking control of the trainer, sending power targets and decoding the data it streams back, all without dropping a sample mid-workout.",
      "As a first Rust project it also meant learning ownership, async with Tokio and how to split a program into crates, while keeping the pieces testable without a trainer plugged in."
    ],
    solution: [
      "The backend is a Rust workspace split into focused crates: Bluetooth (FTMS trainer and heart-rate clients on btleplug), workouts (parses Zwift-format .zwo files into second-by-second ERG targets), analytics (normalized power, TSS, Coggan power zones and zone distribution) and FIT export so rides upload to Strava and other platforms.",
      "An Axum server ties them together, saves rides in SQLite and streams live telemetry over WebSockets to a Next.js dashboard with ride control, workout library, history and device management.",
      "A mock trainer crate implements the same traits as the real Bluetooth clients, so the whole stack can be developed and tested at a desk with no hardware, and each crate has its own unit tests."
    ],
    outcome: [
      "It works end to end: I can pair my trainer and heart-rate strap, ride a structured workout in ERG mode, watch live power and zones, and export the ride as a FIT file.",
      "I've since stopped developing it as a product, but it's where I learned Rust, and that carried straight into Ferric."
    ],
    metrics: [
      { value: "Rust", label: "First Rust project" },
      { value: "6", label: "Workspace crates" },
      { value: "BLE FTMS", label: "Trainer control" },
      { value: ".zwo → .fit", label: "Workouts in, rides out" }
    ],
    bullets: [
      "Controls smart trainers over Bluetooth FTMS, with heart rate from a chest strap.",
      "Runs Zwift-format structured workouts in ERG mode.",
      "Live normalized power, TSS and Coggan power zones.",
      "Saves rides to SQLite and exports FIT files for Strava.",
      "Mock trainer for hardware-free development and testing.",
      "Next.js dashboard fed live over WebSockets."
    ]
  },
  {
    id: simRacingProject.slug,
    featured: true,
    title: simRacingProject.title,
    subtitle: simRacingProject.eyebrow,
    year: "2024–2025",
    role: simRacingProject.status,
    tags: simRacingProject.stack,
    description: simRacingProject.summary,
    heroImage: simRacingProject.heroImage,
    gallery: simRacingProject.gallery,
    links: simRacingProject.links,
    overview:
      "Designed and built as a year-long senior capstone at NDSU, this project spans three custom PCBs, two microcontroller platforms, a real-time operating system, and a PC-side telemetry bridge — all integrated into a working force feedback sim racing system.",
    challenge: [
      "The goal was to build something that behaves like a finished product, not a prototype: responsive under load, modular across devices, and durable enough to actually race with.",
      "Force feedback steering wheels exist commercially, but building one from scratch means solving every layer at once: motor dynamics, embedded communication, USB HID enumeration, live telemetry, and PCB layout — all as one integrated product rather than a collection of disconnected prototypes.",
      "The hardest constraint was keeping the full signal chain tight. From steering wheel input to USB HID report, from Assetto Corsa telemetry data to RPM lighting on the wheel — every link in the system had to be fast and reliable enough to feel immediate in real racing conditions."
    ],
    solution: [
      "The wheelbase runs an STM32F446 with FreeRTOS managing concurrent tasks: a closed-loop motor control loop driving a belt-driven DC motor through a BTS7960B H-bridge, a CAN bus handler relaying live telemetry to the steering wheel, and a USB composite driver presenting the full system as a game controller to the PC.",
      "The steering wheel runs a separate STM32F103, receiving telemetry frames from the wheelbase over CAN and rendering gear, speed, and RPM data onto a Nextion display. All user inputs — buttons, encoders, rotary switches, and paddle shifters —  are routed back to the wheelbase.",
      "The pedals report throttle, brake, and clutch positions via analog angle sensors to the wheelbase, which bundles everything into a single USB HID report. A Python application on the PC reads Assetto Corsa shared memory and forwards live telemetry over USB OTG — faster and lower-overhead than UDP."
    ],
    outcome: [
      "The final system earned top marks and strong feedback from faculty and industry judges at the NDSU Senior Design Expo. It successfully enumerates as a USB game controller, delivers real-time force feedback, and streams live telemetry to the wheel display — all simultaneously and without conflicts.",
      "Beyond the technical result, this project proved out a complete embedded product workflow from scratch: schematic capture and PCB layout in Fusion 360 Electronics, mechanical enclosures designed in Fusion 360, 3D-printed in PA6-CF and ABS, and firmware debugged with a logic analyzer and oscilloscope across two full semesters."
    ],
    metrics: [
      { value: "3", label: "Custom PCBs" },
      { value: "Fusion 360", label: "Modeled & 3D Printed" },
      { value: "FreeRTOS", label: "Real-Time OS" },
      { value: "USB HID", label: "PC Interface" }
    ],
    bullets: simRacingProject.highlights
  },
  {
    id: "shadow-box",
    title: "Race Shadow Box",
    subtitle: "IRONMAN 70.3 Wisconsin keepsake",
    year: "2026",
    role: "Designer & Builder",
    tags: ["Python", "Blender", "GIS / GPX", "3D Printing", "Print Design"],
    description:
      "A shadow box for my first IRONMAN 70.3: a print-ready poster generated from my own race data, with 3D-printed terrain tiles of the swim, bike and run courses. Now building a second for a friend's 100-mile ultramarathon.",
    heroImage: "/media/shadowbox-poster.jpg",
    heroAlt: "IRONMAN 70.3 Wisconsin shadow box poster with finish time, splits and course map",
    overview:
      "After finishing IRONMAN 70.3 Wisconsin I wanted something better on the wall than a medal on a hook. The shadow box combines a custom poster built from my own race data, physical course tiles with real terrain, and a medal mount, all designed to fit together precisely in one frame.",
    challenge: [
      "Off-the-shelf race posters are generic templates. I wanted the real course, the real splits and the real conditions, laid out like a finished product rather than a scrapbook.",
      "The print and the physical parts had to be designed together. Tiles, medal and photo all sit in marked spots on the poster, so sizes and positions had to match to the millimetre or it would show behind glass."
    ],
    solution: [
      "The poster is generated from the race GPX files and OpenStreetMap data: the course is drawn over the real roads and water around Madison, with an elevation profile, pace and distance for each leg. It is laid out at 11 × 17 in with print bleed and exported at 300 dpi.",
      "The course tiles come from a Blender Python pipeline I wrote. It takes each leg's GPX track, pulls free elevation tiles and OpenStreetMap water and roads, and builds a 100 mm square tile in three printable parts: a water base, land with real terrain relief, and the route raised in gold on top. Each part prints in its own filament."
    ],
    outcome: [
      "Wisconsin was the first: a finished poster and course tiles in one shadow box, with every number on it taken from my own race.",
      "The pipeline is reusable, and I'm now building a second one for a friend who ran the Lean Horse 100, a 100-mile ultramarathon in the Black Hills: a landscape poster with every aid station and split, and a shaded-relief terrain tile of the full course."
    ],
    metrics: [
      { value: "3", label: "Terrain tiles" },
      { value: "2", label: "Builds (1 underway)" },
      { value: "11 × 17", label: "Poster, 300 dpi" },
      { value: "GPX → STL", label: "Automated" }
    ],
    bullets: [
      "Poster generated from race GPX, splits and OpenStreetMap data.",
      "Blender Python script turns each course into a 3-part printable terrain tile.",
      "Real elevation from free terrain tiles, with water and roads from OpenStreetMap.",
      "Second build underway for a friend's Lean Horse 100 ultramarathon."
    ],
    gallery: [
      { src: "/media/shadowbox-terrain.webp", alt: "Shaded-relief terrain tile preview for the Lean Horse 100 course, in progress" }
    ]
  },
  {
    id: "sleipnir",
    title: "Sleipnir",
    subtitle: "Phone control & telemetry for my car",
    year: "2026",
    role: "Designer & Engineer",
    status: "In progress (bench-tested; car install and PCB next)",
    tags: ["ESP32", "C / ESP-IDF", "LTE-M", "MQTT", "Home Assistant", "KiCad", "CAN / GMLAN"],
    description:
      "A Tesla-style phone widget for a 2014 Chevy Equinox: remote start, lock and unlock from anywhere, with fuel, coolant temperature, battery voltage and location, over a cellular link I built from the board up.",
    heroImage: "/media/sleipnir-widget.png",
    heroAlt: "Sleipnir phone widgets in small, medium and large sizes showing the car running and locked",
    overview:
      "Sleipnir gives an older car the phone app it never had. An ESP32 in the car talks over LTE-M to my home server, which drives a phone widget for starting, locking and checking on the car. It builds on the car's existing Viper remote start instead of replacing it.",
    challenge: [
      "The car's remote start only works within range of its fob, and there is no way to see whether the car is running, locked or low on fuel. Commercial connected-car add-ons charge a subscription and send your car's data to someone else's cloud.",
      "Starting a car remotely is safety-critical. Whatever I built could not bypass the immobilizer, could not be spoofed, and had to fail safe if the network dropped mid-command."
    ],
    solution: [
      "The Viper module keeps ownership of starting, stopping and every safety shutdown; the ESP32 only asks it to act and reports back. Status comes from the Viper's outputs and from OBD-II over CAN, and lock and unlock will go over the car's GMLAN bus.",
      "Commands are signed with HMAC, carry an expiry time, and are only accepted for a start when the phone is within about half a mile of the car. That rule is enforced on the home server, so a stolen phone session can't start the car from across town.",
      "The link is LTE-M with a low-data standby: a heartbeat every 5 minutes while parked and every 30 seconds while running, which measured at about 1.5 MB a day. MQTT runs through a cloud broker bridged to Home Assistant at home, so nothing on the home network is exposed to the internet.",
      "Firmware has over-the-air updates with SHA-256 verification and rollback, a task watchdog, and a fake-car build that emulates the ECU and Viper on a second board, so the whole system can be tested on the bench. CI builds every firmware variant and tests the car simulator and widget."
    ],
    outcome: [
      "Everything works end to end on the bench: the phone widget, Home Assistant, the cellular link and the firmware against the simulated car. Next it gets connected to the real car, and the carrier PCB, currently being laid out in KiCad, gets finished and built.",
      "Along the way it covers the full stack: schematic and PCB design, embedded C, cellular networking, a message protocol with authentication, a home-server integration and a phone UI."
    ],
    metrics: [
      { value: "LTE-M", label: "Cellular link" },
      { value: "~1.5 MB", label: "Data per day" },
      { value: "HMAC", label: "Signed commands" },
      { value: "0.5 mi", label: "Start geofence" }
    ],
    bullets: [
      "Start, lock and unlock from a phone widget, from anywhere with cell coverage.",
      "Fuel, coolant, battery voltage, RPM and GPS location.",
      "Signed, expiring commands and a geofenced start rule.",
      "OTA firmware updates with verification and rollback.",
      "Bench-testable with a second board emulating the car.",
      "Custom carrier PCB in KiCad: ESP32, LTE-M/GPS modem, CAN and Viper I/O."
    ],
    gallery: [
      { src: "/media/sleipnir-widget-parked.png", alt: "Widget showing the car parked and off", wide: true },
      { src: "/media/sleipnir-pcb.webp", alt: "Carrier PCB layout in progress" },
      { src: "/media/sleipnir-schematic.webp", alt: "Carrier board schematic", wide: true }
    ]
  },
  {
    id: "ferric",
    title: "Ferric",
    subtitle: "Album-art Spotify miniplayer for Windows",
    year: "2026",
    role: "Creator",
    tags: ["Rust", "Tauri", "TypeScript", "Windows Media APIs", "OAuth PKCE"],
    description:
      "A tiny always-on-top Spotify miniplayer that takes its look from the album art: the cover becomes a worn sleeve with a record spinning behind it. Works the moment you install it, with no login.",
    heroImage: "/media/ferric-full-playing.jpg",
    heroAlt: "Ferric's full-size player with album sleeve, record, controls and queue",
    links: [{ label: "GitHub", href: "https://github.com/samuelswedberg/ferric" }],
    overview:
      "Ferric is a compact player that sits on top of whatever you're doing. It reads what's playing straight from Windows, themes itself from the album art, and adds the queue, likes and seeking once you sign in to Spotify.",
    challenge: [
      "Spotify's own window is big, and most third-party miniplayers either need API keys before they do anything or feel like a settings panel rather than something you'd want on screen all day.",
      "It also had to be genuinely light. A player that's always open can't cost noticeable CPU or memory, and it can't phone home."
    ],
    solution: [
      "Now playing and play, pause, next and previous come from the Windows media controls, so it works with zero setup and a free account. Signing in uses Spotify's PKCE flow with your own free client ID, so no secret ships in the app, and the token lives in Windows Credential Manager.",
      "The app is Rust and Tauri, split into crates for media, Spotify, theming and core. The theme crate pulls the accent colour from the album art and renders the sleeve and record with wear, grain and texture.",
      "It comes in three sizes: Full with art and queue, Card, and a thin Strip. It idles near 0% CPU, has no analytics, and only talks to Spotify, to LRCLIB if lyrics are on, and to GitHub to check for updates."
    ],
    outcome: [
      "Approaching v1.0, with signed Windows installers and winget and Scoop listings on the way. Open source under MIT or Apache 2.0."
    ],
    metrics: [
      { value: "Rust", label: "Tauri app" },
      { value: "3", label: "Window sizes" },
      { value: "No login", label: "To start playing" },
      { value: "~0%", label: "Idle CPU" }
    ],
    bullets: [
      "Album-art theming: worn sleeve, spinning record, accent colour from the cover.",
      "Works instantly through Windows media controls; Spotify sign-in adds queue and likes.",
      "PKCE sign-in with no shipped secret; token kept in Windows Credential Manager.",
      "No analytics or telemetry.",
      "Full, Card and Strip sizes, always on top."
    ],
    gallery: [
      { src: "/media/ferric-card.png", alt: "Ferric in Card size", wide: true },
      { src: "/media/ferric-strip.png", alt: "Ferric in Strip size", wide: true }
    ]
  },
  {
    id: "personal-apps",
    title: "Personal App Suite",
    subtitle: "Everyday tools built as Claude artifacts, on one design system",
    year: "2026",
    role: "Creator",
    tags: ["Claude", "AI-Assisted Development", "Design Systems", "HTML / CSS / JS", "Mobile-First"],
    description:
      "A family of small apps I use every day, built with Claude as artifacts: language flashcards, a training and nutrition log, a trip planner, a purchase tracker and a travel calendar, all sharing one design system I made for them.",
    overview:
      "Whenever I caught myself juggling a spreadsheet, a notes app and three browser tabs for something I do often, I built a small app for it instead. Each one runs as a Claude artifact, so it works on my phone and laptop with nothing to host. The suite grew to five apps, and keeping them consistent turned into a project of its own.",
    challenge: [
      "Each app started life in a separate conversation, so they drifted apart: different colours, spacing, buttons and dark-mode rules. Fixing a style meant fixing it five times.",
      "They also had to work as real tools on a phone, used one-handed, not as demos: bottom tabs, large tap targets, saved data and layouts that switch to a sidebar on a desktop."
    ],
    solution: [
      "I built Yggdrasil, a design system with its own tokens, components and two themes: Antaeus (sage neutrals and a green accent, light and dark) and RetroCast, a retro weather-channel look. Every app loads the same shared stylesheet and behaviour script, so a change to Yggdrasil syncs to all of them.",
      "I wrote the conventions down as a reusable Claude skill (naming, page head, tokens, components, the theme switch), so any new app or restyle starts on the system instead of drifting from it.",
      "Hermes: spaced-repetition flashcards for languages, with writing correction and streaks. Antaeus: workout logging plus recipes and macros. Hestia: a trip planner with stays on a map, things to do and day-by-day routes. Andvari: a tracker for researching and deciding on purchases. Atlas: a calendar for time off and travel."
    ],
    outcome: [
      "All five are tools I actually use on my phone and laptop, and switching between them feels like one product.",
      "It changed how I build small tools: describe the need, build it with Claude, and let the design system keep it consistent."
    ],
    metrics: [
      { value: "5", label: "Everyday apps" },
      { value: "1", label: "Shared design system" },
      { value: "2", label: "Themes, light + dark" },
      { value: "0", label: "Servers to run" }
    ],
    bullets: [
      "Five everyday apps built as Claude artifacts.",
      "Yggdrasil design system: shared tokens, components and behaviours.",
      "Two switchable themes, including a retro weather-channel look.",
      "Phone-first layouts that become sidebar apps on desktop.",
      "Conventions captured as a reusable Claude skill.",
      "Theme changes sync to every app at once."
    ]
  },
  {
    id: "aeolus",
    title: "Aeolus",
    subtitle: "Per-app volume control for macOS",
    year: "2026",
    role: "Creator",
    tags: ["Swift", "SwiftUI", "Core Audio", "Real-time Audio"],
    description:
      "A menu-bar app that gives every Mac app its own volume slider and mute, from 0 to 150%, built on Core Audio process taps with no virtual audio driver.",
    heroImage: "/media/aeolus-panel.png",
    heroAlt: "Aeolus menu-bar panel: master volume, output devices, the Keep Mac Microphone switch, and per-app sliders for Chrome at 135%, QuickTime muted and Spotify at 72%",
    overview:
      "macOS has one volume for everything. Aeolus adds a slider for each app that's playing audio, so a video call, music and a game can each sit at their own level, plus a master slider for the output device.",
    challenge: [
      "Until recently, per-app volume on the Mac meant installing a virtual audio driver that reroutes all system sound, which is fragile and breaks with OS updates.",
      "Anything in the audio path runs on a real-time thread. A single memory allocation or lock there causes audible clicks and dropouts, so the code that touches samples has to be written very differently from normal app code."
    ],
    solution: [
      "Aeolus uses the process taps added in macOS 14.2: for each app it creates one tap, one private aggregate device and one IOProc, applies the gain, and plays the result to the output. No driver is installed.",
      "The real-time renderer is isolated and tested on its own: gain changes ramp smoothly instead of clicking, boosted audio is clipped safely, and tests confirm it makes zero allocations. The SwiftUI menu never touches Core Audio directly.",
      "Each app's level is remembered by bundle ID, device changes are handled automatically, and a microphone section stops Bluetooth headsets from taking over the Mac's mic."
    ],
    outcome: [
      "In daily use on my Mac. It's a small app, but it goes deep: Core Audio's property APIs, real-time-safe Swift, and code signing so macOS keeps its audio permission across builds."
    ],
    metrics: [
      { value: "0–150%", label: "Per-app volume" },
      { value: "Core Audio", label: "Process taps" },
      { value: "0", label: "Virtual drivers" },
      { value: "0", label: "RT allocations" }
    ],
    bullets: [
      "A volume slider and mute for every app playing audio.",
      "No virtual audio driver, using macOS 14.2+ process taps.",
      "Real-time renderer with smooth gain ramps, clipping and zero allocations, all tested.",
      "Output device picker and master volume in the same menu.",
      "Remembers each app's level; handles device changes.",
      "Keeps Bluetooth headsets from taking over the microphone."
    ]
  },
]

// The order the projects list shows them in (and the "next project" chain follows).
const ORDER = ["sim-racing-system", "shadow-box", "sleipnir", "ferric", "personal-apps", "aeolus", "goodevening", "forge"]
export const projects: ProjectEntry[] = ORDER.map((id) => entries.find((p) => p.id === id)!).filter(Boolean)

export const sectionLinks = [
  { id: "overview", label: "01. Overview" },
  { id: "challenge", label: "02. The Challenge" },
  { id: "solution", label: "03. Solution" },
  { id: "outcome", label: "04. Outcome" }
]
