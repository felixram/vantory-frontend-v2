"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Menu, X, ChevronRight, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "About", href: "#about" },
];

export function Navigation() {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={[
        "fixed left-0 right-0 top-0 z-50 transition-all duration-300",
        isScrolled
          ? "border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-xl"
          : "bg-transparent",
      ].join(" ")}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:h-20 lg:px-8">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-500/30 to-cyan-600/10 transition-all duration-300 group-hover:from-cyan-500/40 group-hover:to-cyan-600/20" />
            <div className="absolute inset-[1px] rounded-[10px] bg-zinc-950" />
            <span className="relative font-mono text-base font-bold text-cyan-400">
              V
            </span>
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            Vantory
          </span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="group relative px-4 py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-white"
            >
              <span className="relative z-10">{link.label}</span>
              <div className="absolute inset-0 rounded-lg bg-white/[0.03] opacity-0 transition-opacity group-hover:opacity-100" />
            </a>
          ))}
        </div>

        {/* Desktop auth buttons */}
        <div className="hidden items-center gap-3 md:flex">
          <Show when="signed-out">
            <Link href="/sign-in">
              <button className="px-4 py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-white">
                Sign In
              </button>
            </Link>
            <Link href="/sign-in">
              <button className="group relative flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition-all duration-300 hover:shadow-cyan-500/30">
                <span className="relative z-10">Get Started</span>
                <ChevronRight className="relative z-10 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-cyan-500 opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            </Link>
          </Show>
          <Show when="signed-in">
            <Link href="/dashboard" className="group flex items-center gap-2.5">
              <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center">
                <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
                <div className="absolute inset-[1px] rounded-[7px] bg-zinc-900" />
                <span className="relative font-mono text-xs font-bold text-cyan-300">
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <span className="text-sm font-medium text-zinc-300 transition-colors group-hover:text-white">
                {user?.name || "Welcome back"}
              </span>
            </Link>
            <Link href="/dashboard">
              <button className="group relative flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition-all duration-300 hover:shadow-cyan-500/30">
                <span className="relative z-10">Go to Dashboard</span>
                <ChevronRight className="relative z-10 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-cyan-500 opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            </Link>
          </Show>
        </div>

        {/* Mobile menu button */}
        <button
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800/50 hover:text-white md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
        >
          {isMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile menu */}
      <div
        className={[
          "overflow-hidden border-t border-zinc-800/60 bg-zinc-950/95 backdrop-blur-xl transition-all duration-300 md:hidden",
          isMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0",
        ].join(" ")}
      >
        <div className="space-y-1 p-4">
          {navLinks.map((link, index) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setIsMenuOpen(false)}
              style={{ animationDelay: `${index * 50}ms` }}
              className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-800/50 hover:text-white"
            >
              {link.label}
              <ChevronRight className="h-4 w-4 opacity-50" />
            </a>
          ))}
          <div className="mt-4 space-y-2 border-t border-zinc-800/60 pt-4">
            <Show when="signed-out">
              <Link href="/sign-in" onClick={() => setIsMenuOpen(false)}>
                <button className="w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-800">
                  Sign In
                </button>
              </Link>
              <Link href="/sign-in" onClick={() => setIsMenuOpen(false)}>
                <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-3 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4" />
                  Get Started Free
                </button>
              </Link>
            </Show>
            <Show when="signed-in">
              <div className="flex items-center gap-2.5 px-4 py-2">
                <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center">
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500/20 to-cyan-600/5" />
                  <div className="absolute inset-[1px] rounded-[7px] bg-zinc-900" />
                  <span className="relative font-mono text-xs font-bold text-cyan-300">
                    {user?.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
                <span className="text-sm font-medium text-zinc-300">
                  {user?.name || "Welcome back"}
                </span>
              </div>
              <Link href="/dashboard" onClick={() => setIsMenuOpen(false)}>
                <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-3 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4" />
                  Go to Dashboard
                </button>
              </Link>
            </Show>
          </div>
        </div>
      </div>
    </nav>
  );
}
