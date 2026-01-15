"use client"

import { useState } from "react"
import { Plus, Trash2, AlertCircle, Webhook as WebhookIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { type Webhook } from "@/app/settings/page" // Import type from page

interface WebhooksSectionProps {
  webhooks: Webhook[]
  onChange: (webhooks: Webhook[]) => void
}

const WEBHOOK_EVENTS = [
  { id: "relay.success", name: "Success" },
  { id: "relay.failed", name: "Failed" },
  { id: "tank.low", name: "Low Balance" },
]

export function WebhooksSection({ webhooks, onChange }: WebhooksSectionProps) {
  const [newUrl, setNewUrl] = useState("")
  const [selectedEvents, setSelectedEvents] = useState<string[]>([])

  const handleAdd = () => {
    if (!newUrl || selectedEvents.length === 0) return

    const newWebhook: Webhook = {
      id: Date.now().toString(),
      url: newUrl,
      events: selectedEvents,
      active: true
    }

    onChange([...webhooks, newWebhook])
    setNewUrl("")
    setSelectedEvents([])
  }

  const handleDelete = (id: string) => {
    onChange(webhooks.filter(w => w.id !== id))
  }

  const toggleEvent = (eventId: string) => {
    if (selectedEvents.includes(eventId)) {
      setSelectedEvents(prev => prev.filter(e => e !== eventId))
    } else {
      setSelectedEvents(prev => [...prev, eventId])
    }
  }

  return (
    <Card className="p-6 bg-card border border-border">
      <div className="flex items-center gap-2 mb-6">
        <WebhookIcon className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Webhooks</h3>
      </div>

      {/* Add Form */}
      <div className="p-4 rounded-lg border border-border/50 bg-muted/20 mb-8">
        <p className="text-sm font-medium mb-3">Add Endpoint</p>
        <div className="space-y-4">
          <Input
            placeholder="https://api.myapp.com/webhooks/relayer"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            className="bg-background border-border"
          />
          
          <div className="flex flex-wrap gap-2">
            {WEBHOOK_EVENTS.map(ev => (
              <Badge
                key={ev.id}
                variant={selectedEvents.includes(ev.id) ? "default" : "outline"}
                className="cursor-pointer hover:bg-primary/80 select-none"
                onClick={() => toggleEvent(ev.id)}
              >
                {ev.name}
              </Badge>
            ))}
          </div>

          <Button 
            onClick={handleAdd} 
            disabled={!newUrl || selectedEvents.length === 0} 
            className="w-full"
            variant="secondary"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Webhook
          </Button>
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {webhooks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No active webhooks</p>
          </div>
        ) : (
          webhooks.map((hook) => (
            <div key={hook.id} className="p-4 rounded-lg border border-border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-mono truncate mb-2 text-foreground">{hook.url}</p>
                <div className="flex flex-wrap gap-1">
                  {hook.events.map(ev => (
                    <Badge key={ev} variant="secondary" className="text-[10px] h-5 px-2 font-normal">
                      {ev}
                    </Badge>
                  ))}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                onClick={() => handleDelete(hook.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}