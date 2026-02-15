// Chrome Storage Helpers

export interface UserInfo {
  id: number
  email: string
  full_name: string
  organization_id: number | null
  role: string
}

export interface ExtensionSettings {
  notifications_enabled: boolean
  auto_redact: boolean
  show_details_popup: boolean
  api_endpoint: string
}

export interface ScanResult {
  safe: boolean
  entities: Array<{
    type: string
    text: string
    start: number
    end: number
    confidence: number
  }>
  redacted_text: string
  redaction_mapping: Record<string, string>
  latency_ms: number
  log_id: number
  platform: string
  timestamp: number
}

export interface StorageData {
  auth_token: string | null
  user: UserInfo | null
  settings: ExtensionSettings
  session_id: string | null
  last_scan_result: ScanResult | null
  stats: {
    prompts_scanned_today: number
    pii_detected_today: number
    last_reset_date: string
  }
}

const DEFAULT_SETTINGS: ExtensionSettings = {
  notifications_enabled: true,
  auto_redact: true,
  show_details_popup: true,
  api_endpoint: "https://shield-j1h2.onrender.com"
}

const DEFAULT_STORAGE: StorageData = {
  auth_token: null,
  user: null,
  settings: DEFAULT_SETTINGS,
  session_id: null,
  last_scan_result: null,
  stats: {
    prompts_scanned_today: 0,
    pii_detected_today: 0,
    last_reset_date: new Date().toISOString().split("T")[0]
  }
}

// ---- Getters ----

export async function getAuthToken(): Promise<string | null> {
  const result = await chrome.storage.local.get("auth_token")
  return result.auth_token ?? null
}

export async function getUser(): Promise<UserInfo | null> {
  const result = await chrome.storage.local.get("user")
  return result.user ?? null
}

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get("settings")
  return result.settings ?? DEFAULT_SETTINGS
}

export async function getSessionId(): Promise<string> {
  const result = await chrome.storage.local.get("session_id")
  if (result.session_id) return result.session_id

  const newId = crypto.randomUUID()
  await chrome.storage.local.set({ session_id: newId })
  return newId
}

export async function getLastScanResult(): Promise<ScanResult | null> {
  const result = await chrome.storage.local.get("last_scan_result")
  return result.last_scan_result ?? null
}

export async function getStats(): Promise<StorageData["stats"]> {
  const result = await chrome.storage.local.get("stats")
  const stats = result.stats ?? DEFAULT_STORAGE.stats

  // Reset daily stats if it's a new day
  const today = new Date().toISOString().split("T")[0]
  if (stats.last_reset_date !== today) {
    const resetStats = {
      prompts_scanned_today: 0,
      pii_detected_today: 0,
      last_reset_date: today
    }
    await chrome.storage.local.set({ stats: resetStats })
    return resetStats
  }

  return stats
}

// ---- Setters ----

export async function setAuthToken(token: string): Promise<void> {
  await chrome.storage.local.set({ auth_token: token })
}

export async function setUser(user: UserInfo): Promise<void> {
  await chrome.storage.local.set({ user })
}

export async function setSettings(
  settings: Partial<ExtensionSettings>
): Promise<void> {
  const current = await getSettings()
  await chrome.storage.local.set({ settings: { ...current, ...settings } })
}

export async function setLastScanResult(result: ScanResult): Promise<void> {
  await chrome.storage.local.set({ last_scan_result: result })
}

export async function incrementStats(piiDetected: boolean): Promise<void> {
  const stats = await getStats()
  stats.prompts_scanned_today++
  if (piiDetected) stats.pii_detected_today++
  await chrome.storage.local.set({ stats })
}

// ---- Auth Helpers ----

export async function logout(): Promise<void> {
  await chrome.storage.local.remove([
    "auth_token",
    "user",
    "session_id",
    "last_scan_result"
  ])
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getAuthToken()
  return token !== null
}
