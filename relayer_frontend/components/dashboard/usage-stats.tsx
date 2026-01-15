"use client"

import { useState, useEffect } from "react"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { Card } from "@/components/ui/card"
import { getDeveloperCredentials } from "@/lib/storage"
import { getUsageStats, type ChartData } from "@/lib/api"
import { Loader2, TrendingUp } from "lucide-react"

export function UsageStats() {
  const [data, setData] = useState<ChartData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const loadStats = async () => {
      const creds = getDeveloperCredentials()
      if (!creds?.apiKey) {
        setLoading(false)
        return
      }

      try {
        const stats = await getUsageStats(creds.apiKey)
        setData(stats)
      } catch (err) {
        console.error(err)
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-6 mb-8">
        <Card className="p-6 h-75 flex items-center justify-center bg-card border-border">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </Card>
        <Card className="p-6 h-75 flex items-center justify-center bg-card border-border">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </Card>
      </div>
    )
  }

  // Fallback for empty/error state
  if (error || !data) {
    return (
      <div className="p-6 mb-8 text-center text-muted-foreground bg-card border border-border rounded-lg">
        Stats currently unavailable. Make some transactions to see data here.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {/* Gas Spent Chart */}
      <Card className="p-6 bg-card border border-border">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Gas Consumption</h3>
            <p className="text-xs text-muted-foreground">Native tokens spent over last 24h</p>
          </div>
          <TrendingUp className="w-4 h-4 text-primary opacity-50" />
        </div>
        
        <div className="h-62.5 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
              <XAxis 
                dataKey="time" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false}
                minTickGap={30}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false}
                tickFormatter={(value) => value.toFixed(4)}
              />
              <Tooltip
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px"
                }}
                itemStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [`${value.toFixed(6)} ETH`, "Spent"]}
              />
              <Line
                type="monotone"
                dataKey="spent"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "hsl(var(--primary))" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Transaction Success Rate */}
      <Card className="p-6 bg-card border border-border">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Relay Performance</h3>
            <p className="text-xs text-muted-foreground">Transaction status over last 7 days</p>
          </div>
        </div>

        <div className="h-62.5 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} vertical={false} />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
              />
              <Tooltip 
                cursor={{ fill: 'hsl(var(--muted)/0.2)' }}
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px"
                }}
              />
              <Legend wrapperStyle={{ paddingTop: "20px" }} />
              <Bar 
                dataKey="successful" 
                name="Successful" 
                fill="hsl(var(--primary))" 
                radius={[4, 4, 0, 0]} 
                stackId="stack"
              />
              <Bar 
                dataKey="failed" 
                name="Failed" 
                fill="hsl(var(--destructive))" 
                radius={[4, 4, 0, 0]} 
                stackId="stack"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}