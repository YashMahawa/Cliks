import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { RoomForm } from "../components/RoomForm";
import { RoomDemo } from "../components/RoomDemo";
import { HeroCtas } from "../components/HeroCtas";
import { HeroStage } from "../components/HeroStage";
import { InstallOptions } from "../components/InstallOptions";
import { CommandLine } from "../components/CommandBits";
import { CountRoll } from "../components/CountRoll";
import { CarryPanel } from "../components/CarryPanel";
import { LiveTerminal } from "../components/LiveTerminal";
import { soloFrame } from "../lib/tui-frames";

const repoUrl = "https://github.com/YashMahawa/Cliks";
const xUrl = "https://x.com/MahawarYas27492";
const sponsorUrl = "https://github.com/sponsors/YashMahawa";

function GitHubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

const proof = [
  { value: "20", unit: "people", label: "in one public room, placed around your desk" },
  { value: "500", unit: "ms", label: "batches, so the relay never sees single keys" },
  { value: "50", unit: "ms", label: "rounding on every timing offset" },
  { value: "48", unit: "h", label: "idle and the room deletes itself" },
];

const neverSent = [
  "Which key you pressed, or any key code",
  "Mouse position or what you clicked on",
  "Window titles, app names or file names",
  "Your microphone, screen or clipboard",
];

const tones = ["off", "still", "lofi", "cloud", "contemplation", "downtempo", "rain", "fire", "cafe"];

const faqs = [
  {
    q: "Can you read what I type?",
    a: "No. Cliks reduces local input to “keyboard activity happened” on your machine. Key values, codes and content never reach the relay.",
  },
  {
    q: "Is this a microphone stream?",
    a: "No. Teammates receive tiny timing pulses, and each computer plays its own local keyboard and mouse samples.",
  },
  {
    q: "Can I use it alone or offline?",
    a: "Yes. Run cliks solo for a local desk with 1 to 12 simulated coworkers and optional room tones. It needs no team, no capture permission and no internet.",
  },
  {
    q: "What gets stored?",
    a: "The room name, its code and a password hash. Live presence stays in memory. Public rooms expire after 48 hours without a live connection, and reconnecting resets the clock. Self-hosted rooms do not expire by default.",
  },
  {
    q: "Does my terminal get input permission?",
    a: "Not by default. On macOS the separate Cliks Capture app holds Input Monitoring, Linux uses an isolated system helper, and Windows needs no extra permission. A clearly labeled direct mode is optional and reversible.",
  },
  {
    q: "Can I use my own server?",
    a: "Yes. Paste its HTTPS URL under Cliks → More → Server. The public relay stays at 20 people and 500 ms batches; self-hosting unlocks bigger rooms and 100 to 2000 ms batches.",
  },
];

function SectionHead({
  index,
  kicker,
  title,
  children,
}: {
  index: string;
  kicker: string;
  title: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <p className="eyebrow lg:col-span-3">
        <b>{index}</b> &nbsp;{kicker}
      </p>
      <div className="lg:col-span-8">
        <h2 className="h2">{title}</h2>
        {children ? <div className="lead mt-5">{children}</div> : null}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="relative w-full" id="top">
      <header className="site-header">
        <div className="shell grid h-16 grid-cols-[1fr_auto] items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          <a href="#top" className="brand-link" aria-label="Cliks home">
            <Image
              src="/images/cliks-keycap.png"
              alt=""
              width={120}
              height={66}
              className="brand-logo"
              priority
            />
            <span className="brand-word">Cliks</span>
          </a>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Sections">
            <a href="#listen" className="nav-link">How it sounds</a>
            <a href="#privacy" className="nav-link">Privacy</a>
            <a href="#solo" className="nav-link">Solo Desk</a>
            <a href="#install" className="nav-link">Install</a>
          </nav>
          <div className="flex items-center justify-end gap-2">
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Cliks on GitHub"
              className="flex h-9 w-9 items-center justify-center text-soft transition-colors hover:text-fg"
            >
              <GitHubIcon className="h-[18px] w-[18px]" />
            </a>
            <a href="#room" className="btn-tonal h-9 px-3.5 text-sm">
              Create a free room
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="shell grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-12 lg:gap-8 lg:pb-28 lg:pt-24">
          <div className="lg:col-span-5">
            <p className="eyebrow reveal">
              Free and open source · macOS, Linux and Windows
            </p>
            <h1 className="display h1 reveal reveal-d1 mt-6">
              Ambient coworking for remote teams
            </h1>
            <p className="lead reveal reveal-d2 mt-6">
              Cliks plays your teammates&rsquo; typing as soft desk sounds, placed where they sit around you.
              It sends that someone typed, never what.
            </p>
            <div className="reveal reveal-d3">
              <HeroCtas />
              <p className="mt-6 font-mono text-xs text-mute">
                Up to 20 people a room · no account · no microphone
              </p>
            </div>
          </div>
          <div className="reveal reveal-d2 lg:col-span-7 lg:col-start-6 xl:col-span-6 xl:col-start-7">
            <HeroStage />
          </div>
        </section>

        {/* How it sounds */}
        <section id="listen" className="scroll-mt-16 border-t border-line py-20 sm:py-28">
          <div className="shell">
            <SectionHead index="01" kicker="How it sounds" title="A room you hear, not a call you join">
              Each teammate gets a seat around your desk. Keys from someone near you sound close and
              to one side; someone across the room sounds farther away. Press play and listen for 14 seconds.
            </SectionHead>

            <div className="mt-14 grid items-center gap-12 lg:grid-cols-12">
              <div id="demo" className="scroll-mt-24 lg:col-span-6">
                <RoomDemo />
              </div>
              <ul className="space-y-0 lg:col-span-5 lg:col-start-8">
                {[
                  ["Spatial seats", "Near, mid and far seats with left and right placement, mixed on your machine."],
                  ["Real samples", "Recorded keyboards and mice, not synthesized beeps."],
                  ["Quick signals", "Wave, nice, coffee, celebrate and break, sent to the whole room."],
                  ["Flow you can hear", "When the room goes quiet you notice, and so does the status line."],
                ].map(([t, b]) => (
                  <li key={t} className="step">
                    <h3 className="h3">{t}</h3>
                    <p className="mt-2 pb-6 text-soft">{b}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="proof mt-20">
              {proof.map((p) => (
                <div key={p.label}>
                  <div className="proof-num">
                    <CountRoll value={p.value} />
                    <span className="proof-unit">{p.unit}</span>
                  </div>
                  <p className="mt-3 max-w-[15rem] text-sm text-mute">{p.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy, on the white ground */}
        <section id="privacy" className="ground-inv scroll-mt-16 py-20 sm:py-28">
          <div className="shell">
            <SectionHead index="02" kicker="Privacy" title="The relay gets timing, never your words">
              Your keys are reduced to &ldquo;keyboard activity happened&rdquo; before anything leaves your
              computer. Here is the exact message a teammate&rsquo;s machine receives.
            </SectionHead>

            <CarryPanel className="mt-14 grid gap-6 pl-6 md:pl-10 lg:grid-cols-12">
              <div className="carry-block lg:col-span-5">
                <div className="code-card">
                  <header>
                    <span>What you type</span>
                    <span>stays on your machine</span>
                  </header>
                  <pre>
                    <span className="tok-k">$ </span>git commit -m &quot;fix the login race&quot;
                  </pre>
                </div>
              </div>
              <div className="carry-block lg:col-span-7">
                <div className="code-card is-dark">
                  <header>
                    <span>What Cliks sends</span>
                    <span>activity_batch</span>
                  </header>
                  <pre>{`{
  `}<span className="tok-k">&quot;type&quot;</span>{`: `}<span className="tok-s">&quot;activity_batch&quot;</span>{`,
  `}<span className="tok-k">&quot;batchStartedAt&quot;</span>{`: 1780000000000,
  `}<span className="tok-k">&quot;events&quot;</span>{`: [
    { `}<span className="tok-k">&quot;kind&quot;</span>{`: `}<span className="tok-s">&quot;keyboard&quot;</span>{`, `}<span className="tok-k">&quot;offsetMs&quot;</span>{`: 0 },
    { `}<span className="tok-k">&quot;kind&quot;</span>{`: `}<span className="tok-s">&quot;keyboard&quot;</span>{`, `}<span className="tok-k">&quot;offsetMs&quot;</span>{`: 100 },
    { `}<span className="tok-k">&quot;kind&quot;</span>{`: `}<span className="tok-s">&quot;mouse&quot;</span>{`, `}<span className="tok-k">&quot;button&quot;</span>{`: `}<span className="tok-s">&quot;left&quot;</span>{`, `}<span className="tok-k">&quot;offsetMs&quot;</span>{`: 300 },
    { `}<span className="tok-k">&quot;kind&quot;</span>{`: `}<span className="tok-s">&quot;keyboard&quot;</span>{`, `}<span className="tok-k">&quot;offsetMs&quot;</span>{`: 500 }
  ]
}`}</pre>
                </div>
              </div>
              <div className="carry-block lg:col-span-12">
                <div className="grid gap-x-10 gap-y-0 border-t border-line pt-8 md:grid-cols-2 lg:grid-cols-4">
                  {neverSent.map((item) => (
                    <p key={item} className="flex gap-3 pb-5 text-[15px]">
                      <span className="mt-[0.55em] h-px w-3 flex-none bg-[#0f0f0f]" aria-hidden />
                      <span>
                        <span className="text-mute">Never sent:</span> {item}
                      </span>
                    </p>
                  ))}
                </div>
                <a
                  href={`${repoUrl}/blob/main/docs/architecture.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="draw-link mt-2 text-sm font-medium"
                >
                  Read the architecture notes
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                </a>
              </div>
            </CarryPanel>
          </div>
        </section>

        {/* Solo desk */}
        <section id="solo" className="scroll-mt-16 py-20 sm:py-28">
          <div className="shell grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow">
                <b>03</b> &nbsp;Solo Desk
              </p>
              <h2 className="h2 mt-6">A working room when your team is offline</h2>
              <p className="lead mt-5">
                <span className="font-mono text-[0.92em] text-fg">cliks solo</span> fills a local desk with
                1 to 12 simulated coworkers and a room tone you pick. No team, no network, nothing captured.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {tones.map((t) => (
                  <span key={t} className="tone-chip">
                    {t}
                  </span>
                ))}
              </div>
              <CommandLine value="cliks solo" className="mt-8 max-w-sm" />
            </div>
            <div className="lg:col-span-7">
              <LiveTerminal
                frame={soloFrame}
                cols={104}
                title="cliks solo"
                solo
                label="The Cliks Solo Desk: six simulated coworkers around your desk, a sound mix with keyboard and click levels, and the rain window room tone."
              />
            </div>
          </div>
        </section>

        {/* Start a room */}
        <section id="room" className="scroll-mt-16 border-t border-line py-20 sm:py-28">
          <div className="shell">
            <SectionHead index="04" kicker="Start a room" title="Three steps from here to a full desk">
              Make a room, send the code, and your team is in. No signup and no dashboard.
            </SectionHead>

            <div className="mt-14 grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <RoomForm />
              </div>
              <ol id="install" className="scroll-mt-24 space-y-10 lg:col-span-5 lg:col-start-8">
                <li className="step">
                  <span className="step-num">01</span>
                  <h3 className="h3 mt-2">Create the room</h3>
                  <p className="mt-2 text-soft">Name it and set a delete password. You get a code like CLIK-7Q2M4X.</p>
                </li>
                <li className="step">
                  <span className="step-num">02</span>
                  <h3 className="h3 mt-2">Install Cliks once</h3>
                  <p className="mb-4 mt-2 text-soft">A native binary for your system, with a source build as a fallback.</p>
                  <InstallOptions />
                </li>
                <li className="step">
                  <span className="step-num">03</span>
                  <h3 className="h3 mt-2">Join with the code</h3>
                  <p className="mb-4 mt-2 text-soft">Everyone runs one line and takes a seat around you.</p>
                  <CommandLine value="cliks join CLIK-XXXXXX" />
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 border-t border-line py-20 sm:py-28">
          <div className="shell grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="eyebrow">
                <b>05</b> &nbsp;FAQ
              </p>
              <h2 className="h2 mt-6">Questions about Cliks</h2>
            </div>
            <div className="faq lg:col-span-8">
              {faqs.map((f) => (
                <details key={f.q}>
                  <summary>
                    {f.q}
                    <span className="faq-plus" aria-hidden />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Close */}
        <section className="border-t border-line py-24 sm:py-32">
          <div className="shell">
            <p className="close-type">
              Work alone,
              <br />
              <em>together.</em>
            </p>
            <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-soft">Free, MIT licensed, on macOS, Linux and Windows.</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <a href="#room" className="btn-primary h-12 px-6 text-[15px]">
                  Create a free room
                  <ArrowRight className="btn-arrow h-4 w-4" strokeWidth={1.75} aria-hidden />
                </a>
                <a
                  href={repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost h-12 px-6 text-[15px]"
                >
                  <GitHubIcon />
                  Star on GitHub
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0a0a0a] border-t border-line">
        <div className="shell grid gap-10 py-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <a href="#top" className="brand-link" aria-label="Cliks home">
              <Image src="/images/cliks-keycap.png" alt="" width={120} height={66} className="brand-logo" />
              <span className="brand-word">Cliks</span>
            </a>
            <p className="mt-4 max-w-xs text-sm text-mute">
              Ambient coworking for remote teams, built in the open.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm md:col-span-6 md:col-start-7" aria-label="Footer">
            <a className="nav-link w-fit" href={repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
            <a className="nav-link w-fit" href={`${repoUrl}/releases`} target="_blank" rel="noopener noreferrer">Releases</a>
            <a className="nav-link w-fit" href={`${repoUrl}/blob/main/docs/setup.md`} target="_blank" rel="noopener noreferrer">Setup guide</a>
            <a className="nav-link w-fit" href={`${repoUrl}/issues/new`} target="_blank" rel="noopener noreferrer">Report a problem</a>
            <a className="nav-link w-fit" href={sponsorUrl} target="_blank" rel="noopener noreferrer">Sponsor</a>
            <a className="nav-link w-fit" href={xUrl} target="_blank" rel="noopener noreferrer">Follow on X</a>
          </nav>
        </div>
        <div className="shell flex flex-col gap-2 border-t border-line py-6 font-mono text-[11px] text-mute sm:flex-row sm:justify-between">
          <span>MIT licensed · {new Date().getFullYear()}</span>
          <span>Set in Host Grotesk and JetBrains Mono</span>
        </div>
      </footer>
    </div>
  );
}
