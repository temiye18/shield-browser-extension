// Shield API Client

import { API_BASE_URL, API_ENDPOINTS } from "./constants"
import { getAuthToken, getSettings } from "./storage"

interface ApiResponse<T> {
  ok: boolean
  data?: T
  error?: string
  status: number
}

async function getBaseUrl(): Promise<string> {
  const settings = await getSettings()
  return settings.api_endpoint || API_BASE_URL
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const baseUrl = await getBaseUrl()
  const url = `${baseUrl}${endpoint}`

  const token = await getAuthToken()

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>)
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return {
        ok: false,
        error: errorData.detail || `HTTP ${response.status}`,
        status: response.status
      }
    }

    const data = await response.json()
    return { ok: true, data, status: response.status }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
      status: 0
    }
  }
}

// ---- Auth Endpoints ----

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: {
    id: number
    email: string
    full_name: string
    organization_id: number | null
    role: string
  }
}

export interface RegisterRequest {
  email: string
  password: string
  full_name?: string
  organization_name?: string
}

export interface RegisterResponse {
  id: number
  email: string
  full_name: string
  organization_id: number | null
  access_token: string
  token_type: string
}

export async function login(
  data: LoginRequest
): Promise<ApiResponse<LoginResponse>> {
  return apiRequest<LoginResponse>(API_ENDPOINTS.LOGIN, {
    method: "POST",
    body: JSON.stringify(data)
  })
}

export async function register(
  data: RegisterRequest
): Promise<ApiResponse<RegisterResponse>> {
  return apiRequest<RegisterResponse>(API_ENDPOINTS.REGISTER, {
    method: "POST",
    body: JSON.stringify(data)
  })
}

export async function getMe(): Promise<ApiResponse<LoginResponse["user"]>> {
  return apiRequest(API_ENDPOINTS.ME)
}

// ---- Detection Endpoints ----

export interface ScanRequest {
  text: string
  session_id?: string
  ai_platform?: string
}

export interface ScanResponse {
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
}

export async function scanText(
  data: ScanRequest
): Promise<ApiResponse<ScanResponse>> {
  return apiRequest<ScanResponse>(API_ENDPOINTS.SCAN, {
    method: "POST",
    body: JSON.stringify(data)
  })
}

// ---- Connection Test ----

export async function testConnection(): Promise<boolean> {
  const baseUrl = await getBaseUrl()
  try {
    const response = await fetch(`${baseUrl}/health`)
    return response.ok
  } catch {
    return false
  }
}
