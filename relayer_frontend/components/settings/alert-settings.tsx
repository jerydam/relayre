"use client"

import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Bell } from "lucide-react"

interface AlertSettingsProps {
  threshold: number
  emailEnabled: boolean
  onThresholdChange: (val: number) => void
  onEmailToggle: (val: boolean) => void
}

export function AlertSettings({ 
  threshold, 
  emailEnabled, 
  onThresholdChange, 
  onEmailToggle 
}: AlertSettingsProps) {
  
  return (
    <Card className="p-6 bg-card border border-border">
      <div className="flex items-center gap-2 mb-6">
        <Bell className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Alerts & Limits</h3>
      </div>

      <div className="space-y-6">
        <div className="grid gap-2">
          <label className="text-sm font-medium text-foreground">Low Balance Threshold</label>
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                type="number"
                value={threshold}
                onChange={(e) => onThresholdChange(parseFloat(e.target.value) || 0)}
                className="pl-7 bg-background border-border text-foreground"
                placeholder="5.00"
                step="0.01"
                min="0"
              />
            </div>
            <span className="text-sm text-muted-foreground whitespace-nowrap">USD</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Trigger an alert when your Gas Tank drops below this value.
          </p>
        </div>

        <div className="flex items-center justify-between p-3 bg-background/50 rounded-lg border border-border">
          <div>
            <label className="text-sm font-medium text-foreground">Email Notifications</label>
            <p className="text-xs text-muted-foreground">Receive critical alerts via email</p>
          </div>
          <Switch 
            checked={emailEnabled}
            onCheckedChange={onEmailToggle}
          />
        </div>
      </div>
    </Card>
  )
}