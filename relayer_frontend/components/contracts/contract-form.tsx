"use client"

import { useState } from "react"
import { Loader2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { fetchAbi } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

interface ContractFormProps {
  onContractAdded: (contract: any) => void
}

const CHAIN_MAP: { [key: string]: number } = {
  base: 8453,
  arbitrum: 42161,
  optimism: 10,
  celo: 42220,
  lisk: 1135,
  ethereum: 1,
  polygon: 137,
}

export function ContractForm({ onContractAdded }: ContractFormProps) {
  const [chain, setChain] = useState("base")
  const [address, setAddress] = useState("")
  const [loading, setLoading] = useState(false)
  const [functions, setFunctions] = useState<any[]>([])
  const [selectedFunctions, setSelectedFunctions] = useState<string[]>([])
  const { toast } = useToast()

  const handleFetchFunctions = async () => {
    if (!address || address.length < 42) {
      toast({ title: "Error", description: "Invalid contract address", variant: "destructive" })
      return
    }

    setLoading(true)
    setFunctions([])
    setSelectedFunctions([])

    try {
      const response = await fetchAbi(CHAIN_MAP[chain], address)
      if (response.functions.length === 0) {
        toast({ title: "Notice", description: "No write functions found in this contract." })
      } else {
        setFunctions(response.functions)
        toast({ title: "Success", description: `Found ${response.functions.length} functions` })
      }
    } catch (error) {
      toast({
        title: "Fetch Failed",
        description: error instanceof Error ? error.message : "Could not fetch ABI",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddWhitelist = () => {
    onContractAdded({
      address,
      chain,
      functions: selectedFunctions.length === 0 ? ["*"] : selectedFunctions, // * means all if none selected? Or force select.
    })
    setAddress("")
    setFunctions([])
    setSelectedFunctions([])
    toast({ title: "Whitelisted", description: "Contract added to your configuration" })
  }

  return (
    <Card className="p-6 bg-card border border-border mb-8">
      <h3 className="text-lg font-semibold text-foreground mb-4">Add Contract</h3>
      
      <div className="grid gap-4 md:grid-cols-4 mb-4">
        <div className="md:col-span-1">
          <label className="text-xs text-muted-foreground mb-1 block">Network</label>
          <select
            value={chain}
            onChange={(e) => setChain(e.target.value)}
            className="w-full h-10 px-3 rounded-md bg-background border border-input text-sm"
          >
            {Object.keys(CHAIN_MAP).map(k => (
              <option key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="text-xs text-muted-foreground mb-1 block">Contract Address</label>
          <Input 
            placeholder="0x..." 
            value={address} 
            onChange={(e) => setAddress(e.target.value)}
            className="font-mono"
          />
        </div>
        <div className="md:col-span-1 flex items-end">
          <Button 
            onClick={handleFetchFunctions} 
            disabled={loading || !address} 
            className="w-full"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
            Fetch
          </Button>
        </div>
      </div>

      {functions.length > 0 && (
        <div className="border border-border rounded-lg overflow-hidden animate-in fade-in slide-in-from-top-2">
          <div className="bg-muted/50 p-3 border-b border-border flex justify-between items-center">
            <span className="text-sm font-medium">Select Allowed Functions</span>
            <div className="flex gap-2 text-xs">
              <button 
                onClick={() => setSelectedFunctions(functions.map(f => f.signature))}
                className="text-primary hover:underline"
              >
                Select All
              </button>
              <span className="text-muted-foreground">|</span>
              <button 
                onClick={() => setSelectedFunctions([])}
                className="text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto p-2 bg-background/50 space-y-1">
            {functions.map((func) => (
              <label key={func.signature} className="flex items-start gap-3 p-2 hover:bg-muted/50 rounded cursor-pointer group">
                <input
                  type="checkbox"
                  className="mt-1 rounded border-muted-foreground"
                  checked={selectedFunctions.includes(func.signature)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedFunctions([...selectedFunctions, func.signature])
                    else setSelectedFunctions(selectedFunctions.filter(f => f !== func.signature))
                  }}
                />
                <div className="flex-1 grid">
                  <span className="text-sm font-medium font-mono text-foreground group-hover:text-primary transition-colors">
                    {func.name}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono truncate" title={func.signature}>
                    {func.signature}
                  </span>
                </div>
              </label>
            ))}
          </div>
          <div className="p-3 border-t border-border bg-muted/20">
            <Button onClick={handleAddWhitelist} className="w-full" disabled={selectedFunctions.length === 0}>
              Add {selectedFunctions.length} Functions to Whitelist
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}