"use client"
import { useState, useEffect } from "react"
import { getDeveloperCredentials } from "@/lib/storage"
import { getRelayLogs, LogEntry } from "@/lib/api"
import { Card } from "@/components/ui/card"
import { CheckCircle, AlertCircle, Clock } from "lucide-react"

export function RecentActivity() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const creds = getDeveloperCredentials()
    if (creds?.apiKey) {
      getRelayLogs(creds.apiKey)
        .then(setLogs)
        .finally(() => setLoading(false))
    }
  }, [])

  if (loading) return <div className="p-6">Loading activity...</div>

  return (
    <Card className="p-6 bg-card border border-border h-full flex flex-col">
      <h3 className="text-lg font-semibold text-foreground mb-4">Recent Transactions</h3>
      <div className="space-y-3 overflow-y-auto max-h-75">
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No transactions yet.</p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/30">
              {log.status === 'success' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <AlertCircle className="w-5 h-5 text-red-500" />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-mono truncate">{log.tx_hash}</p>
                <p className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">{(parseInt(log.cost_native) / 1e18).toFixed(6)} ETH</p>
                <p className="text-xs text-muted-foreground capitalize">{log.status}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}