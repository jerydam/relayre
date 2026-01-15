"use client"

import { useState, useEffect } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { ContractForm } from "@/components/contracts/contract-form"
import { WhitelistTable } from "@/components/contracts/whitelist-table"

export default function ContractsPage() {
  const [contracts, setContracts] = useState<any[]>([])

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem("gas_station_whitelist")
    if (saved) setContracts(JSON.parse(saved))
  }, [])

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem("gas_station_whitelist", JSON.stringify(contracts))
  }, [contracts])

  const handleAddContract = (contract: any) => {
    setContracts(prev => [...prev, { ...contract, id: Date.now().toString() }])
  }

  const handleDeleteContract = (id: string) => {
    setContracts(prev => prev.filter(c => c.id !== id))
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Access Control" />
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-5xl mx-auto space-y-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Contract Whitelist</h2>
              <p className="text-muted-foreground">
                Define exactly which contracts and functions your API key is allowed to call.
              </p>
            </div>
            
            <ContractForm onContractAdded={handleAddContract} />
            <WhitelistTable entries={contracts} onDelete={handleDeleteContract} />
          </div>
        </main>
      </div>
    </div>
  )
}