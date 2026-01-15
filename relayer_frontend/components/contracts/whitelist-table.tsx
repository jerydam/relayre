"use client"

import { Trash2, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface WhitelistEntry {
  id: string
  address: string
  chain: string
  functions: string[]
}

interface Props {
  entries: WhitelistEntry[]
  onDelete: (id: string) => void
}

export function WhitelistTable({ entries, onDelete }: Props) {
  if (entries.length === 0) {
    return (
      <Card className="py-12 border-dashed flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium">No Contracts Whitelisted</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
          Add contracts above to allow the relayer to interact with them. 
          Requests to non-whitelisted contracts will be rejected.
        </p>
      </Card>
    )
  }

  return (
    <Card className="border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Network</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Contract</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Functions</th>
              <th className="text-right py-3 px-4 font-medium text-muted-foreground">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {entries.map((entry) => (
              <tr key={entry.id} className="hover:bg-muted/20">
                <td className="py-3 px-4">
                  <Badge variant="outline" className="capitalize font-normal">{entry.chain}</Badge>
                </td>
                <td className="py-3 px-4 font-mono text-xs">
                  {entry.address}
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1">
                    {entry.functions.slice(0, 3).map(fn => (
                      <span key={fn} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
                        {fn.split('(')[0]}
                      </span>
                    ))}
                    {entry.functions.length > 3 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
                        +{entry.functions.length - 3} more
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4 text-right">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-destructive hover:bg-destructive/10"
                    onClick={() => onDelete(entry.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}