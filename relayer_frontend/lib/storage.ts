export interface DeveloperCredentials {
  apiKey: string
  gasTankAddress: string
  walletIndex: number
  developerName: string
  createdAt: string
}

const STORAGE_KEY = "gas_station_developer"

export function saveDeveloperCredentials(credentials: DeveloperCredentials): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials))
  } catch (error) {
    console.error("Failed to save credentials:", error)
  }
}

export function getDeveloperCredentials(): DeveloperCredentials | null {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : null
  } catch (error) {
    console.error("Failed to retrieve credentials:", error)
    return null
  }
}

export function clearDeveloperCredentials(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error("Failed to clear credentials:", error)
  }
}
// Add this new function to lib/storage.ts

export function updateStoredApiKey(newApiKey: string): void {
  try {
    const current = getDeveloperCredentials()
    if (current) {
      const updated = { ...current, apiKey: newApiKey }
      localStorage.setItem("gas_station_developer", JSON.stringify(updated))
    }
  } catch (error) {
    console.error("Failed to update stored API key:", error)
  }
}