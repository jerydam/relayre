"use client"

import { useState, useEffect } from "react"
import { Loader2, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"

// API & Storage
import { getDeveloperCredentials } from "@/lib/storage"
import { getDeveloperProfile, updateSettings } from "@/lib/api"

// Components
import { ApiKeySection } from "@/components/settings/api-key-section"
import { AlertSettings } from "@/components/settings/alert-settings"
import { WebhooksSection } from "@/components/settings/webhooks-section"

// Types
export interface Webhook {
  id: string
  url: string
  events: string[]
  active: boolean
}

export interface SettingsState {
  alert_threshold: number
  email_alerts: boolean
  webhooks: Webhook[]
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [apiKey, setApiKey] = useState<string | null>(null)
  
  // Initialize state with default values to avoid "undefined" errors
  const [settings, setSettings] = useState<SettingsState>({
    alert_threshold: 5.0,
    email_alerts: true,
    webhooks: []
  })
  
  const { toast } = useToast()

  // 1. Load Data on Mount
  useEffect(() => {
    async function loadData() {
      try {
        const creds = getDeveloperCredentials()
        if (!creds?.apiKey) {
          setLoading(false)
          return
        }
        
        setApiKey(creds.apiKey)
        
        const profile = await getDeveloperProfile(creds.apiKey)
        
        // Merge DB settings with defaults to prevent crashes
        setSettings({
          alert_threshold: profile.settings?.alert_threshold ?? 5.0,
          email_alerts: profile.settings?.email_alerts ?? true,
          webhooks: profile.settings?.webhooks ?? []
        })
      } catch (error) {
        console.error("Failed to load settings:", error)
        toast({ 
          title: "Error loading settings", 
          description: "Could not fetch your profile data.", 
          variant: "destructive" 
        })
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [toast])

  // 2. Handle Save
  const handleSave = async () => {
    if (!apiKey) return
    setSaving(true)
    try {
      await updateSettings(apiKey, settings)
      toast({ title: "Saved", description: "Settings updated successfully" })
    } catch (error) {
      console.error("Save error:", error)
      toast({ title: "Error", description: "Failed to save settings", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  // 3. Loading State
  if (loading) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Settings" />
        
        <main className="flex-1 overflow-y-auto p-8 relative">
          <div className="max-w-3xl mx-auto space-y-8 pb-24">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Developer Settings</h2>
              <p className="text-muted-foreground">
                Manage your API credentials, notifications, and integrations.
              </p>
            </div>
            
            {/* Component 1: API Key */}
            <ApiKeySection />
            
            {/* Component 2: Alerts */}
            <AlertSettings 
              threshold={settings.alert_threshold}
              emailEnabled={settings.email_alerts}
              onThresholdChange={(val) => setSettings(s => ({...s, alert_threshold: val}))}
              onEmailToggle={(val) => setSettings(s => ({...s, email_alerts: val}))}
            />
            
            {/* Component 3: Webhooks */}
            <WebhooksSection 
              webhooks={settings.webhooks}
              onChange={(newWebhooks) => setSettings(s => ({...s, webhooks: newWebhooks}))}
            />

            {/* Floating Save Button */}
            <div className="fixed bottom-8 right-8 z-50">
              <Button 
                onClick={handleSave} 
                disabled={saving}
                className="shadow-lg h-14 px-8 rounded-full text-lg font-medium transition-all hover:scale-105"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}