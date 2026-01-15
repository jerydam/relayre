"use client"

import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { TransactionTable } from "@/components/logs/transaction-table"

export default function LogsPage() {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Transaction Logs" />
        <main className="flex-1 overflow-auto">
          <div className="p-8">
            <TransactionTable />
          </div>
        </main>
      </div>
    </div>
  )
}
