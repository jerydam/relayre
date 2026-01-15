"use client"
import { useState } from "react"
import { Copy, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface TopUpModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  address: string
}

export function TopUpModal({ open, onOpenChange, address }: TopUpModalProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-card border border-border">
        <DialogHeader>
          <DialogTitle>Fund Your Gas Tank</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="p-4 bg-muted/30 rounded-lg border border-border text-center">
             {/* Simple visual representation of QR */}
            <div className="w-48 h-48 mx-auto bg-white p-2 rounded mb-4">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${address}`} 
                alt="Wallet Address QR"
                className="w-full h-full"
              />
            </div>
            <p className="text-xs text-muted-foreground">Scan to deposit ETH (Base, Arb, Opt, Mainnet)</p>
          </div>

          <div className="bg-background/50 rounded-lg p-4 border border-border">
            <p className="text-xs text-muted-foreground mb-2">Wallet Address</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono text-foreground break-all">{address}</code>
              <Button variant="ghost" size="sm" onClick={handleCopy} className="h-8 w-8 p-0 shrink-0">
                {copied ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          
          <div className="text-xs text-center text-muted-foreground">
            Send native tokens (ETH) to this address. The balance will update automatically after a few confirmations.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}