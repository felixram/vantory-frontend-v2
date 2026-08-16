import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Box, Users, FileText, BarChart3, Package, TrendingUp, ArrowRight } from "lucide-react";
import { FeatureCard } from "./FeatureCard";

const features = [
  {
    icon: Box,
    title: "Item Management",
    description:
      "Create, organize, and track all your inventory items with detailed information and categories.",
  },
  {
    icon: Users,
    title: "Provider Network",
    description:
      "Manage your suppliers and vendors with contact information, terms, and performance tracking.",
  },
  {
    icon: FileText,
    title: "Order History",
    description:
      "Save and track all your orders with detailed records for better decision making.",
  },
  {
    icon: BarChart3,
    title: "Real-time Analytics",
    description:
      "Get powerful insights into your inventory performance and trends with visual analytics.",
  },
  {
    icon: Package,
    title: "Stock Tracking",
    description:
      "Monitor stock levels, set minimum thresholds, and receive alerts for low inventory.",
  },
  {
    icon: TrendingUp,
    title: "Advanced Reports",
    description:
      "Generate detailed reports to analyze inventory valuation, trends, and supplier performance.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative overflow-hidden bg-zinc-950 py-24 lg:py-32">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-px w-[800px] -translate-x-1/2 bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />
        <div className="absolute -right-40 top-40 h-[400px] w-[400px] rounded-full bg-cyan-500/[0.03] blur-[100px]" />
        <div className="absolute -left-40 bottom-40 h-[300px] w-[300px] rounded-full bg-cyan-600/[0.02] blur-[80px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto mb-16 max-w-2xl text-center lg:mb-20">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.05] px-3 py-1">
            <div className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            <span className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-300">
              Features
            </span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Everything You Need to{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-cyan-500 bg-clip-text text-transparent">
              Manage Inventory
            </span>
          </h2>
          <p className="mt-6 text-base leading-relaxed text-zinc-400 sm:text-lg">
            Powerful features designed to help you track, manage, and optimize
            your inventory operations.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              index={index}
            />
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 text-center lg:mt-20">
          <p className="mb-6 text-sm text-zinc-500">
            Ready to streamline your inventory management?
          </p>
          <Show when="signed-out">
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
            >
              Get started for free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Show>
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Show>
        </div>
      </div>
    </section>
  );
}
