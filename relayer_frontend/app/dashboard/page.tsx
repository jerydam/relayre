"use client"

import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { GasTankHero } from "@/components/dashboard/gas-tank-hero"
import { UsageStats } from "@/components/dashboard/usage-stats"
import { RecentActivity } from "@/components/dashboard/recent-activity"
import { RegisterModal } from "@/components/dashboard/register-modal"
import { getDeveloperCredentials } from "@/lib/storage"
import { useEffect, useState } from "react"

export default function DashboardPage() {
  const [showRegister, setShowRegister] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const credentials = getDeveloperCredentials()
    if (!credentials) {
      setShowRegister(true)
    }
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Dashboard" />
        <main className="flex-1 overflow-auto">
          <div className="p-8">
            <GasTankHero />
            <UsageStats />
            <RecentActivity />
          </div>
        </main>
      </div>
      <RegisterModal open={showRegister} onOpenChange={setShowRegister} onSuccess={() => setShowRegister(false)} />
    </div>
  )
}
