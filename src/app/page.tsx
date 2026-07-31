import Link from "next/link";
import { Navigation } from "@/components/landing/Navigation";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-zinc-950">
      {/* Noise texture overlay */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      <Navigation />

      <main>
        <HeroSection />
        <FeaturesSection />

        {/* Footer */}
        <footer className="relative border-t border-zinc-800/60 bg-zinc-950">
          <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
            <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
              {/* Logo */}
              <div className="flex items-center gap-3">
                <div className="relative flex h-8 w-8 items-center justify-center">
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
                  <div className="absolute inset-[1px] rounded-[7px] bg-zinc-950" />
                  <span className="relative font-mono text-sm font-bold text-cyan-400">V</span>
                </div>
                <span className="text-base font-semibold text-white">Vantory</span>
              </div>

              {/* Links */}
              <div className="flex items-center gap-6 text-sm">
                <a href="#features" className="text-zinc-500 transition-colors hover:text-white">Features</a>
                <a href="#pricing" className="text-zinc-500 transition-colors hover:text-white">Pricing</a>
                <a href="#about" className="text-zinc-500 transition-colors hover:text-white">About</a>
              </div>

              {/* Copyright */}
              <p className="text-sm text-zinc-600">
                © {new Date().getFullYear()} Vantory. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
