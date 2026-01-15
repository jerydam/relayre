"use client"

import { useState, useEffect } from "react"
import { Copy, Eye, EyeOff, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TopUpModal } from "./top-up-modal"
import { getDeveloperCredentials } from "@/lib/storage"
import { getNativeBalance } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

// Default to a Base RPC, can be made dynamic
const DEFAULT_RPC = "https://mainnet.base.org" 

export function GasTankHero() {
  const [revealed, setRevealed] = useState(false)
  const [topUpOpen, setTopUpOpen] = useState(false)
  const [credentials, setCredentials] = useState<any>(null)
  const [balance, setBalance] = useState("0.0000")
  const [loadingBalance, setLoadingBalance] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const creds = getDeveloperCredentials()
    setCredentials(creds)
    if (creds?.gasTankAddress) {
      fetchBalance(creds.gasTankAddress)
    }
  }, [])

  const fetchBalance = async (address: string) => {
    setLoadingBalance(true)
    try {
      const bal = await getNativeBalance(address, DEFAULT_RPC)
      setBalance(bal)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingBalance(false)
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({ title: "Copied", description: "Copied to clipboard" })
  }

  if (!credentials) {
    return (
      <div className="p-8 border border-dashed border-border rounded-lg text-center">
        <p className="text-muted-foreground">No account found. Please register first.</p>
      </div>
    )
  }

  return (
    <>
      <div className="bg-linear-to-br from-card via-card to-card/80 border border-border rounded-lg p-8 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          {/* Balance Section */}
          <div>
            <p className="text-muted-foreground text-sm mb-2">Gas Tank Balance (Base Network)</p>
            <div className="flex items-end gap-3">
              <h2 className="text-4xl font-bold text-foreground">{balance} ETH</h2>
              <Button 
                variant="ghost" 
                size="icon" 
                className="mb-1 h-8 w-8"
                onClick={() => fetchBalance(credentials.gasTankAddress)}
                disabled={loadingBalance}
              >
                <RefreshCw className={`w-4 h-4 ${loadingBalance ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              ≈ ${(parseFloat(balance) * 2500).toFixed(2)} USD
            </p>
            <Button
              onClick={() => setTopUpOpen(true)}
              className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Top Up Gas Tank
            </Button>
          </div>

          {/* Status */}
          <div className="space-y-4 md:text-right">
            <div>
              <p className="text-muted-foreground text-sm mb-2">Status</p>
              <div className="flex items-center gap-2 md:justify-end">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                <span className="text-foreground font-medium">Relayer Active</span>
              </div>
            </div>
            <div>
              <p className="text-muted-foreground text-sm mb-2">Developer Account</p>
              <span className="text-foreground font-semibold text-lg">{credentials.developerName}</span>
            </div>
          </div>
        </div>

        {/* API Key Section */}
        <div className="bg-background/50 rounded-lg p-4 mb-4 border border-border/50">
          <div className="flex items-center justify-between mb-2">
            <p className="text-muted-foreground text-sm font-medium">API Key</p>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setRevealed(!revealed)} className="h-6 w-6 p-0">
                {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => handleCopy(credentials.apiKey)}>
                <Copy className="w-4 h-4 mr-1" /> Copy
              </Button>
            </div>
          </div>
          <code className="text-foreground font-mono text-sm block overflow-hidden text-ellipsis">
            {revealed ? credentials.apiKey : `sk_${'*'.repeat(24)}${credentials.apiKey.slice(-4)}`}
          </code>
        </div>

        {/* Address Section */}
        <div className="bg-background/50 rounded-lg p-4 border border-border/50">
          <div className="flex items-center justify-between mb-2">
            <p className="text-muted-foreground text-sm font-medium">Gas Tank Address</p>
            <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => handleCopy(credentials.gasTankAddress)}>
              <Copy className="w-4 h-4 mr-1" /> Copy
            </Button>
          </div>
          <code className="text-foreground font-mono text-sm break-all">{credentials.gasTankAddress}</code>
        </div>
      </div>

      <TopUpModal 
        open={topUpOpen} 
        onOpenChange={setTopUpOpen} 
        address={credentials.gasTankAddress} 
      />
    </>
  )
}