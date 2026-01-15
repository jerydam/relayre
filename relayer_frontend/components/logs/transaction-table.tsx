"use client"

import { useState, useEffect } from "react"
import { ChevronDown, CheckCircle, AlertCircle, Clock, ExternalLink, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getDeveloperCredentials } from "@/lib/storage"
import { getRelayLogs, LogEntry } from "@/lib/api"
import { formatDistanceToNow } from "date-fns" // You might need: npm install date-fns

// Extended interface for UI state
interface ExtendedLogEntry extends LogEntry {
  expanded?: boolean
}

export function TransactionTable() {
  const [logs, setLogs] = useState<ExtendedLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLogs = async () => {
      const creds = getDeveloperCredentials()
      if (creds?.apiKey) {
        try {
          // Fetch last 50 logs
          const data = await getRelayLogs(creds.apiKey)
          setLogs(data)
        } catch (error) {
          console.error("Failed to fetch logs", error)
        } finally {
          setLoading(false)
        }
      } else {
        setLoading(false)
      }
    }

    fetchLogs()
  }, [])

  const toggleExpanded = (id: string) => {
    setLogs(prev => prev.map(log => 
      log.id === id ? { ...log, expanded: !log.expanded } : log
    ))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success": return <CheckCircle className="w-5 h-5 text-green-500" />
      case "pending": return <Clock className="w-5 h-5 text-yellow-500 animate-pulse" />
      case "failed": return <AlertCircle className="w-5 h-5 text-red-500" />
      default: return <Clock className="w-5 h-5 text-gray-500" />
    }
  }

  // Format gas cost from Wei to ETH
  const formatCost = (costWei: string) => {
    if (!costWei) return "0.0000 ETH"
    const eth = parseInt(costWei) / 1e18
    return `${eth.toFixed(6)} ETH`
  }

  // Helper to open explorer
  const openExplorer = (chainId: number, hash: string) => {
    const explorers: {[key: number]: string} = {
      1: "https://etherscan.io/tx/",
      8453: "https://basescan.org/tx/",
      42220: "https://celoscan.io/tx/",
      42161: "https://arbiscan.io/tx/",
      137: "https://polygonscan.com/tx/"
    }
    const url = explorers[chainId] ? `${explorers[chainId]}${hash}` : `https://etherscan.io/tx/${hash}`
    window.open(url, '_blank')
  }

  if (loading) {
    return (
      <Card className="p-12 flex justify-center items-center bg-card border-border">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </Card>
    )
  }

  if (logs.length === 0) {
    return (
      <Card className="p-12 text-center bg-card border border-border">
        <p className="text-muted-foreground">No transactions found. Start using the Relayer API to see logs here.</p>
      </Card>
    )
  }

  return (
    <Card className="p-6 bg-card border border-border">
      <h3 className="text-lg font-semibold text-foreground mb-6">Transaction Logs</h3>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="w-8 py-3 px-4"></th>
              <th className="text-left py-3 px-4 font-medium">Status</th>
              <th className="text-left py-3 px-4 font-medium">Time</th>
              <th className="text-left py-3 px-4 font-medium">Tx Hash</th>
              <th className="text-left py-3 px-4 font-medium">Function</th>
              <th className="text-left py-3 px-4 font-medium">Gas Cost</th>
              <th className="text-left py-3 px-4 font-medium">To</th>
              <th className="text-right py-3 px-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <>
                <tr 
                  key={log.id} 
                  className={`hover:bg-muted/20 transition-colors cursor-pointer ${log.expanded ? 'bg-muted/30' : ''}`}
                  onClick={() => toggleExpanded(log.id)}
                >
                  <td className="py-4 px-4">
                    <ChevronDown className={`w-4 h-4 transition-transform ${log.expanded ? "rotate-180" : ""}`} />
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(log.status)}
                      <span className="capitalize hidden sm:inline">{log.status}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                  </td>
                  <td className="py-4 px-4">
                    <code className="text-xs font-mono bg-background/50 px-2 py-1 rounded border border-border">
                      {log.tx_hash.slice(0, 6)}...{log.tx_hash.slice(-4)}
                    </code>
                  </td>
                  <td className="py-4 px-4 font-medium text-foreground">
                    {/* Placeholder: You could update backend log_tx to save function names if available */}
                    <span className="opacity-70 font-mono text-xs">Method Call</span>
                  </td>
                  <td className="py-4 px-4 font-mono text-xs">
                    {formatCost(log.cost_native)}
                  </td>
                  <td className="py-4 px-4">
                    <code className="text-xs font-mono text-muted-foreground">
                      {log.to_address.slice(0, 6)}...{log.to_address.slice(-4)}
                    </code>
                  </td>
                  <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 w-8 p-0"
                      onClick={() => openExplorer(log.chain_id, log.tx_hash)}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>

                {/* Expanded Details Row */}
                {log.expanded && (
                  <tr className="bg-muted/10 border-b border-border/50">
                    <td colSpan={8} className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-2">
                          <p className="font-semibold text-muted-foreground uppercase">Transaction Hash</p>
                          <code className="block bg-background p-2 rounded border border-border break-all font-mono select-all">
                            {log.tx_hash}
                          </code>
                        </div>
                        <div className="space-y-2">
                          <p className="font-semibold text-muted-foreground uppercase">Target Contract</p>
                          <code className="block bg-background p-2 rounded border border-border break-all font-mono select-all">
                            {log.to_address}
                          </code>
                        </div>
                        <div className="space-y-2">
                          <p className="font-semibold text-muted-foreground uppercase">Chain ID</p>
                          <p className="text-foreground">{log.chain_id}</p>
                        </div>
                        <div className="space-y-2">
                          <p className="font-semibold text-muted-foreground uppercase">Timestamp</p>
                          <p className="text-foreground">{new Date(log.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}