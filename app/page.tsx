import Link from "next/link";
import {
  UserMinus,
  TrendingUp,
  UserPlus,
  History,
  Users,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DashboardPreview } from "@/components/dashboard-preview";

const FEATURES = [
  {
    icon: UserMinus,
    title: "Unfollower Detection",
    description: "Every sync compares your current followers against the last known list, so quiet unfollows don't go unnoticed.",
  },
  {
    icon: TrendingUp,
    title: "Follower Growth",
    description: "Watch your follower count move over days, months, or the full history you've collected — no guesswork.",
  },
  {
    icon: UserPlus,
    title: "New Followers",
    description: "See exactly who followed you since your last sync, with a direct link to their profile.",
  },
  {
    icon: History,
    title: "Historical Analytics",
    description: "Every snapshot is kept, so growth spikes, dips, and unfollow waves stay visible long after they happen.",
  },
  {
    icon: Users,
    title: "Relationship Tracking",
    description: "Sort your audience into mutual follows, people you follow back, and one-sided follows in one view.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy & Security",
    description: "Connected with official X OAuth. We never see or store your password, and you can disconnect any time.",
  },
];

const STEPS = [
  {
    number: "1",
    title: "Connect",
    description: "Connect your X account securely through X's own sign-in screen — FollowWatch never sees your password.",
  },
  {
    number: "2",
    title: "Track",
    description: "We periodically compare your follower list against the last snapshot we took.",
  },
  {
    number: "3",
    title: "Discover",
    description: "See new followers and unfollowers the moment your next sync picks them up.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-display font-bold">
            F
          </div>
          <span className="font-display text-lg font-semibold">FollowWatch</span>
        </div>
        <a href="/api/auth/login">
          <Button variant="outline" size="sm">
            Connect X Account
          </Button>
        </a>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl gap-12 px-6 pb-24 pt-12 lg:grid-cols-2 lg:items-center">
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Know Who Unfollowed You.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            Track your X followers, discover who unfollowed you, and understand how your
            audience is growing over time.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="/api/auth/login">
              <Button variant="accent" size="lg">
                Connect X Account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
            <a href="#how-it-works">
              <Button variant="outline" size="lg">
                See How It Works
              </Button>
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Uses official X OAuth — we never ask for your X password.
          </p>
        </div>
        <DashboardPreview />
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-border bg-card/50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">How it works</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.number}>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground">
                  {step.number}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">
            Everything you need to understand your audience
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <Card key={feature.title} className="p-6">
                <feature.icon className="h-6 w-6 text-accent" />
                <h3 className="mt-4 font-display font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section className="border-t border-border bg-card/50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Privacy, by design</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              "We don't need your X password — ever.",
              "Authentication uses X's own OAuth 2.0 sign-in screen.",
              "API credentials are stored securely on the server, never in your browser.",
              "You can disconnect your account at any time from Settings.",
              "You can permanently delete your stored data whenever you choose.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="font-display text-3xl font-semibold">Start Tracking Your Followers</h2>
          <p className="mt-3 text-muted-foreground">
            Connect your X account in a few seconds. No password required.
          </p>
          <a href="/api/auth/login" className="mt-8 inline-block">
            <Button variant="accent" size="lg">
              Connect X Account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </section>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>FollowWatch is an independent application and is not affiliated with or endorsed by X Corp.</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
            <Link href="/settings" className="hover:text-foreground">Data Deletion</Link>
            <Link href="/contact" className="hover:text-foreground">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
