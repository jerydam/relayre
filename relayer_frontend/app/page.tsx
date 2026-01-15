"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Zap, Lock, Rocket } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-card/30">
      {/* Navigation */}
      <nav className="border-b border-border/40 sticky top-0 z-50 backdrop-blur-sm bg-background/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">Gas Station</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="outline">Dashboard</Button>
            </Link>
            <Link href="/dashboard">
              <Button className="bg-primary hover:bg-primary/90">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center space-y-6 mb-12">
          <h2 className="text-5xl md:text-6xl font-bold text-foreground text-balance">
            Sponsor Gas Fees for Your Users
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
            Gas Station is the easiest way to sponsor transaction gas fees. Deploy an API key, fund your tank, and let
            your users transact for free.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4">
            <Link href="/dashboard">
              <Button size="lg" className="bg-primary hover:bg-primary/90">
                Start for Free <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-12">
          <div className="p-6 rounded-lg border border-border/40 bg-card/50 hover:bg-card/80 transition-colors">
            <Rocket className="w-8 h-8 text-primary mb-3" />
            <h3 className="text-lg font-semibold mb-2">Deploy in Minutes</h3>
            <p className="text-muted-foreground">
              Generate an API key and fund your gas tank instantly. No complex setup required.
            </p>
          </div>
          <div className="p-6 rounded-lg border border-border/40 bg-card/50 hover:bg-card/80 transition-colors">
            <Lock className="w-8 h-8 text-primary mb-3" />
            <h3 className="text-lg font-semibold mb-2">Secure & Trustworthy</h3>
            <p className="text-muted-foreground">
              Granular whitelisting, contract-level control, and real-time monitoring of all transactions.
            </p>
          </div>
          <div className="p-6 rounded-lg border border-border/40 bg-card/50 hover:bg-card/80 transition-colors">
            <Zap className="w-8 h-8 text-primary mb-3" />
            <h3 className="text-lg font-semibold mb-2">Pay Only for What You Use</h3>
            <p className="text-muted-foreground">
              No setup fees, no monthly charges. Just pay for the gas you sponsor.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
