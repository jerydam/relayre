"use client"

import { useState, useEffect } from "react"
import { Copy, Eye, EyeOff, RotateCw, Key, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
// Import the new functions
import { getDeveloperCredentials, updateStoredApiKey } from "@/lib/storage"
import { rollApiKey } from "@/lib/api" 
import { useToast } from "@/hooks/use-toast"

export function ApiKeySection() {
  const [revealed, setRevealed] = useState(false)
  const [showRollConfirm, setShowRollConfirm] = useState(false)
  const [rolling, setRolling] = useState(false)
  const [credentials, setCredentials] = useState<any>(null)
  const { toast } = useToast()

  useEffect(() => {
    setCredentials(getDeveloperCredentials())
  }, [])

  const handleRollKey = async () => {
    if (!credentials?.apiKey) return

    setRolling(true)
    try {
      // 1. Call Backend
      const newKey = await rollApiKey(credentials.apiKey)
      
      // 2. Update Local Storage
      updateStoredApiKey(newKey)
      
      // 3. Update Local State
      setCredentials((prev: any) => ({ ...prev, apiKey: newKey }))
      
      toast({
        title: "Success",
        description: "Your API key has been rotated. Please update your applications.",
      })
      setShowRollConfirm(false)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to roll API key. Please try again.",
        variant: "destructive",
      })
    } finally {
      setRolling(false)
    }
  }

  const handleCopy = () => {
    if (credentials?.apiKey) {
      navigator.clipboard.writeText(credentials.apiKey)
      toast({ title: "Copied", description: "API key copied to clipboard" })
    }
  }

  if (!credentials) return null

  const apiKey = credentials.apiKey || ""

  return (
    <>
      <Card className="p-6 bg-card border border-border">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">API Credentials</h3>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRollConfirm(true)}
            disabled={rolling}
            className="border-destructive/50 text-destructive hover:bg-destructive/10"
          >
            {rolling ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RotateCw className="w-4 h-4 mr-2" />}
            Roll Key
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-foreground mb-2">Secret Key</p>
            <div className="bg-background/50 border border-border rounded-lg p-3 flex items-center justify-between gap-4">
              <code className="text-sm font-mono text-foreground flex-1 break-all">
                {revealed ? apiKey : `${apiKey.slice(0, 8)}...${apiKey.slice(-4)}`}
              </code>
              <div className="flex items-center gap-1 shrink-0">
                <Button variant="ghost" size="icon" onClick={() => setRevealed(!revealed)} className="h-8 w-8">
                  {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCopy}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Registered on {credentials.createdAt ? new Date(credentials.createdAt).toLocaleDateString() : "Unknown date"}.
            </p>
          </div>
        </div>
      </Card>

      <AlertDialog open={showRollConfirm} onOpenChange={setShowRollConfirm}>
        <AlertDialogContent className="bg-card border border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>Roll API Key?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will <strong>invalidate your current key immediately</strong>. 
              Any running applications using the old key will stop working until updated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel disabled={rolling}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault() // Prevent auto-close to show loading state
                handleRollKey()
              }} 
              disabled={rolling}
              className="bg-destructive hover:bg-destructive/90"
            >
              {rolling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Rolling...
                </>
              ) : (
                "I understand, roll key"
              )}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}