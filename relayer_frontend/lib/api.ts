import { getDeveloperCredentials } from "./storage"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001"

// --- TYPES ---

export interface RegisterRequest {
  name: string
  whitelist?: Array<{
    contractAddress: string
    allowedFunctions: string[]
  }>
}

export interface RegisterResponse {
  success: boolean
  apiKey: string
  gasTankAddress: string
  walletIndex: number
  message: string
}

export interface RelayResponse {
  success: boolean
  txHash: string
  gasTankAddress: string
  message: string
}

export interface FetchAbiResponse {
  success: boolean
  contract: string
  functions: Array<{
    name: string
    signature: string
    selector: string
    inputs: string[]
  }>
}

export interface FetchAbiRequest {
  chainId: number
  contractAddress: string
}

export interface DeveloperProfile {
  name: string
  gasTankAddress: string
  settings: {
    alert_threshold: number
    email_alerts: boolean
    webhooks: Array<{ id: string, url: string, events: string[], active: boolean }>
  }
  whitelist: Record<string, string[]>
}

export interface LogEntry {
  id: string
  tx_hash: string
  chain_id: number
  to_address: string
  cost_native: string
  status: string
  created_at: string
}

export interface ChartData {
  lineData: Array<{ time: string; spent: number }>
  barData: Array<{ name: string; successful: number; failed: number }>
}

// --- API FUNCTIONS ---

export async function registerDeveloper(request: RegisterRequest): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.detail || `Registration failed: ${response.statusText}`)
  }

  return response.json()
}
// Add this to your existing imports/functions

export async function rollApiKey(currentApiKey: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/developer/roll-key`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "X-API-Key": currentApiKey 
    },
    body: JSON.stringify({}),
  })

  if (!response.ok) {
    throw new Error("Failed to roll API key")
  }

  const data = await response.json()
  return data.newApiKey
}
export async function fetchAbi(chainId: number, contractAddress: string): Promise<FetchAbiResponse> {
  const response = await fetch(`${API_BASE_URL}/utils/fetch-abi`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chainId, contractAddress }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.detail || "Failed to fetch ABI")
  }

  return response.json()
}

export async function getNativeBalance(address: string, rpcUrl: string): Promise<string> {
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_getBalance",
        params: [address, "latest"],
      }),
    })
    
    const data = await response.json()
    
    if (data.error) {
      console.error("RPC Error:", data.error)
      return "0.0000"
    }
    
    const balanceWei = BigInt(data.result)
    const balanceEth = Number(balanceWei) / 1e18
    
    return balanceEth.toFixed(4)
  } catch (error) {
    console.error("Balance fetch failed", error)
    return "0.0000"
  }
}

export async function getDeveloperProfile(apiKey: string): Promise<DeveloperProfile> {
  const response = await fetch(`${API_BASE_URL}/developer/me`, {
    headers: { "X-API-Key": apiKey }
  })
  if (!response.ok) throw new Error("Failed to fetch profile")
  return response.json()
}

export async function updateSettings(apiKey: string, settings: any) {
  const response = await fetch(`${API_BASE_URL}/developer/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
    body: JSON.stringify(settings),
  })
  if (!response.ok) throw new Error("Failed to update settings")
  return response.json()
}

export async function getRelayLogs(apiKey: string): Promise<LogEntry[]> {
  const response = await fetch(`${API_BASE_URL}/developer/logs?limit=50`, {
    headers: { "X-API-Key": apiKey }
  })
  if (!response.ok) return []
  const data = await response.json()
  return data.logs
}

export async function getUsageStats(apiKey: string): Promise<ChartData> {
  const response = await fetch(`${API_BASE_URL}/developer/stats`, {
    headers: { "X-API-Key": apiKey }
  })
  
  if (!response.ok) {
    throw new Error("Failed to fetch stats")
  }
  
  const data = await response.json()
  return data.charts
}