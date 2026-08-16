import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { ArrowRight, Sparkles, Package, Play, MapPin, ShieldCheck } from "lucide-react";

const stats = [
  { icon: Package, value: "Unlimited", label: "Products & SKUs", color: "cyan" },
  { icon: MapPin, value: "Multi-Location", label: "Inventory Tracking", color: "emerald" },
  { icon: ShieldCheck, value: "Role-Based", label: "Access Control", color: "violet" },
] as const;

export function HeroSection() {
  return (
    <section className="relative min-h-screen overflow-hidden bg-zinc-950">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-cyan-500/[0.07] blur-[100px]" />
        <div className="absolute -right-40 top-40 h-[400px] w-[400px] rounded-full bg-cyan-600/[0.05] blur-[80px]" />
        <div className="absolute bottom-0 left-1/2 h-[300px] w-[600px] -translate-x-1/2 rounded-full bg-cyan-500/[0.03] blur-[60px]" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-6 pt-20 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <div className="mb-8 inline-flex animate-in fade-in slide-in-from-bottom-4 duration-700 [animation-delay:100ms] [animation-fill-mode:both]">
            <div className="group flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.05] px-4 py-2 transition-all duration-300 hover:border-cyan-500/30 hover:bg-cyan-500/[0.08]">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-300">
                Streamline Your Business
              </span>
            </div>
          </div>

          {/* Heading */}
          <h1 className="animate-in fade-in slide-in-from-bottom-6 duration-700 [animation-delay:200ms] [animation-fill-mode:both]">
            <span className="block text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
              Complete Inventory
            </span>
            <span className="mt-2 block text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
              <span className="bg-gradient-to-r from-cyan-400 via-cyan-300 to-cyan-500 bg-clip-text text-transparent">
                Management
              </span>
              <span className="text-white"> Made Simple</span>
            </span>
          </h1>

          {/* Subheading */}
          <p className="mx-auto mt-8 max-w-2xl text-base leading-relaxed text-zinc-400 animate-in fade-in slide-in-from-bottom-6 duration-700 sm:text-lg md:text-xl [animation-delay:300ms] [animation-fill-mode:both]">
            Manage your items, track providers, save orders, and get powerful
            analytics all in one place. Built for businesses that want to stay
            organized and grow efficiently.
          </p>

          {/* CTA buttons */}
          <div className="mt-10 flex flex-col items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-6 duration-700 sm:flex-row [animation-delay:400ms] [animation-fill-mode:both]">
            <Show when="signed-out">
              <Link href="/sign-in">
                <button className="group relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-cyan-500/25 transition-all duration-300 hover:shadow-cyan-500/40">
                  <span className="relative z-10">Start Free Trial</span>
                  <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-cyan-500 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              </Link>
              <Link href="/sign-in">
                <button className="group flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-8 py-4 text-base font-semibold text-amber-400 transition-all duration-300 hover:border-amber-500/50 hover:bg-amber-500/20">
                  <Play className="h-5 w-5" />
                  Try Demo
                </button>
              </Link>
            </Show>
            <Show when="signed-in">
              <Link href="/dashboard">
                <button className="group relative flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-cyan-500/25 transition-all duration-300 hover:shadow-cyan-500/40">
                  <span className="relative z-10">Go to Dashboard</span>
                  <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-cyan-500 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              </Link>
            </Show>
            <a href="#features">
              <button className="group flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/50 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:border-zinc-600 hover:bg-zinc-800/50">
                Learn More
                <ArrowRight className="h-5 w-5 text-zinc-500 transition-all group-hover:translate-x-1 group-hover:text-cyan-400" />
              </button>
            </a>
          </div>

          {/* Stats */}
          <div className="mt-20 grid grid-cols-1 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-700 sm:grid-cols-3 [animation-delay:600ms] [animation-fill-mode:both]">
            {stats.map((stat) => (
              <div key={stat.label} className="group flex flex-col items-center">
                <div
                  className={[
                    "mb-3 flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300",
                    stat.color === "cyan"
                      ? "bg-cyan-500/10 group-hover:bg-cyan-500/20"
                      : stat.color === "emerald"
                        ? "bg-emerald-500/10 group-hover:bg-emerald-500/20"
                        : "bg-violet-500/10 group-hover:bg-violet-500/20",
                  ].join(" ")}
                >
                  <stat.icon
                    className={[
                      "h-5 w-5 transition-colors",
                      stat.color === "cyan"
                        ? "text-cyan-400"
                        : stat.color === "emerald"
                          ? "text-emerald-400"
                          : "text-violet-400",
                    ].join(" ")}
                  />
                </div>
                <span className="font-mono text-2xl font-bold text-white sm:text-3xl">
                  {stat.value}
                </span>
                <span className="mt-1 text-sm text-zinc-400">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-zinc-950 to-transparent" />
    </section>
  );
}
