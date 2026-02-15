// Shield Background Service Worker
// Handles API calls, message routing, notifications, badge

import { getMe, login, register, scanText } from "~src/lib/api"
import type { LoginRequest, RegisterRequest, ScanRequest } from "~src/lib/api"
import {
  BADGE_CLEAR_DELAY_MS,
  BADGE_COLORS,
  MESSAGE_TYPES
} from "~src/lib/constants"
import {
  logout as clearStorage,
  getAuthToken,
  getSessionId,
  getSettings,
  incrementStats,
  setAuthToken,
  setLastScanResult,
  setUser
} from "~src/lib/storage"
import type { ScanResult } from "~src/lib/storage"

// ── Message Listener ──

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message)
    .then(sendResponse)
    .catch((err) => sendResponse({ success: false, error: err.message }))
  return true // Keeps the message channel open for async response
})

async function handleMessage(message: any): Promise<any> {
  switch (message.type) {
    case MESSAGE_TYPES.SCAN_PROMPT:
      return handleScanPrompt(message.data)

    case MESSAGE_TYPES.LOGIN:
      return handleLogin(message.data)

    case MESSAGE_TYPES.REGISTER:
      return handleRegister(message.data)

    case MESSAGE_TYPES.GET_USER:
      return handleGetUser()

    case MESSAGE_TYPES.LOGOUT:
      return handleLogout()

    default:
      return { success: false, error: `Unknown message type: ${message.type}` }
  }
}

// ── Scan Prompt Handler ──

async function handleScanPrompt(data: {
  text: string
  platform: string
}): Promise<any> {
  const token = await getAuthToken()
  if (!token) {
    return { success: false, error: "Not authenticated", authRequired: true }
  }

  const sessionId = await getSessionId()

  const scanRequest: ScanRequest = {
    text: data.text,
    session_id: sessionId,
    ai_platform: data.platform
  }

  const response = await scanText(scanRequest)

  if (!response.ok) {
    // Fail open — let the prompt through if API fails
    console.error("[Shield] Scan API error:", response.error)
    if (response.status === 401) {
      return { success: false, error: "Session expired", authRequired: true }
    }
    return { success: false, error: response.error }
  }

  const scanData = response.data!

  // Update storage with latest scan result
  const scanResult: ScanResult = {
    safe: scanData.safe,
    entities: scanData.entities,
    redacted_text: scanData.redacted_text,
    redaction_mapping: scanData.redaction_mapping,
    latency_ms: scanData.latency_ms,
    log_id: scanData.log_id,
    platform: data.platform,
    timestamp: Date.now()
  }
  await setLastScanResult(scanResult)
  await incrementStats(!scanData.safe)

  // Show notification and update badge if PII detected
  if (!scanData.safe) {
    const entityCount = scanData.entities.length
    await showNotification(entityCount)
    await updateBadge(entityCount)
  }

  return { success: true, data: scanData }
}

// ── Auth Handlers ──

async function handleLogin(data: LoginRequest): Promise<any> {
  const response = await login(data)
  if (!response.ok) {
    return { success: false, error: response.error }
  }

  const loginData = response.data!
  await setAuthToken(loginData.access_token)
  await setUser(loginData.user)

  return { success: true, data: loginData.user }
}

async function handleRegister(data: RegisterRequest): Promise<any> {
  const response = await register(data)
  if (!response.ok) {
    return { success: false, error: response.error }
  }

  const regData = response.data!
  await setAuthToken(regData.access_token)
  await setUser({
    id: regData.id,
    email: regData.email,
    full_name: regData.full_name,
    organization_id: regData.organization_id,
    role: "admin"
  })

  return { success: true }
}

async function handleGetUser(): Promise<any> {
  const token = await getAuthToken()
  if (!token) return { success: false, error: "Not authenticated" }

  const response = await getMe()
  if (!response.ok) {
    return { success: false, error: response.error }
  }

  return { success: true, data: response.data }
}

async function handleLogout(): Promise<any> {
  await clearStorage()
  await chrome.action.setBadgeText({ text: "" })
  return { success: true }
}

// ── Notifications ──

async function showNotification(entityCount: number): Promise<void> {
  const settings = await getSettings()
  if (!settings.notifications_enabled) return

  chrome.notifications.create({
    type: "basic",
    iconUrl: chrome.runtime.getURL("assets/icon128.png"),
    title: "🛡️ PII Detected",
    message: `${entityCount} sensitive item${entityCount > 1 ? "s" : ""} redacted`,
    priority: 1
  })
}

// ── Badge ──

async function updateBadge(count: number): Promise<void> {
  await chrome.action.setBadgeText({ text: String(count) })
  await chrome.action.setBadgeBackgroundColor({
    color: BADGE_COLORS.PII_DETECTED
  })

  // Clear badge after delay
  setTimeout(async () => {
    await chrome.action.setBadgeText({ text: "" })
  }, BADGE_CLEAR_DELAY_MS)
}

// ── Install Listener ──

chrome.runtime.onInstalled.addListener(async () => {
  // Generate session ID on install
  await getSessionId()
  console.log("[Shield] Extension installed and ready")
})
