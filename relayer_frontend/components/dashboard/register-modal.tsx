"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { registerDeveloper } from "@/lib/api"
import { saveDeveloperCredentials } from "@/lib/storage"
import { useToast } from "@/hooks/use-toast"

interface RegisterModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function RegisterModal({ open, onOpenChange, onSuccess }: RegisterModalProps) {
  const [step, setStep] = useState(1)
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)
  const [credentials, setCredentials] = useState<any>(null)
  const { toast } = useToast()

  const handleRegister = async () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Please enter your developer name",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const response = await registerDeveloper({ name })
      setCredentials(response)
      saveDeveloperCredentials({
        apiKey: response.apiKey,
        gasTankAddress: response.gasTankAddress,
        walletIndex: response.walletIndex,
        developerName: name,
        createdAt: new Date().toISOString(),
      })
      setStep(2)
      toast({
        title: "Success",
        description: "Developer account created successfully!",
      })
    } catch (error) {
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (step === 2) {
      onSuccess()
      onOpenChange(false)
      setStep(1)
      setName("")
      setCredentials(null)
    } else {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border border-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {step === 1 ? "Create Developer Account" : "Account Created!"}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? "Register to get your API key and Gas Tank address"
              : "Your credentials have been generated. Fund your Gas Tank address to start relaying."}
          </DialogDescription>
        </DialogHeader>

        {step === 1 ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Developer Name</label>
              <Input
                placeholder="My App"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-background border-border text-foreground"
              />
            </div>
            <Button onClick={handleRegister} disabled={loading} className="w-full bg-primary hover:bg-primary/90">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Card className="p-4 bg-background/50 border border-success/30">
              <p className="text-sm text-muted-foreground mb-1">API Key</p>
              <code className="text-foreground font-mono text-sm break-all">{credentials?.apiKey}</code>
            </Card>

            <Card className="p-4 bg-background/50 border border-success/30">
              <p className="text-sm text-muted-foreground mb-1">Gas Tank Address</p>
              <code className="text-foreground font-mono text-sm break-all">{credentials?.gasTankAddress}</code>
            </Card>

            <div className="bg-warning/10 border border-warning/30 rounded-lg p-4">
              <p className="text-sm font-semibold text-warning mb-2">Next Steps:</p>
              <ol className="text-sm text-foreground space-y-1 list-decimal list-inside">
                <li>Copy your Gas Tank Address above</li>
                <li>Send native tokens (ETH, BASE, etc.) to fund it</li>
                <li>Your dashboard will update when funds arrive</li>
              </ol>
            </div>

            <Button onClick={handleClose} className="w-full bg-primary hover:bg-primary/90">
              Got It, Take Me to Dashboard
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
