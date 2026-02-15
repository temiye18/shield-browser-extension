// Shield Browser Extension Constants

export const API_BASE_URL =
  process.env.PLASMO_PUBLIC_API_URL || "https://shield-j1h2.onrender.com"

export const API_ENDPOINTS = {
  SCAN: "/v1/detect/scan",
  LOGIN: "/v1/auth/login",
  REGISTER: "/v1/auth/register",
  ME: "/v1/auth/me"
} as const

export const MESSAGE_TYPES = {
  SCAN_PROMPT: "SCAN_PROMPT",
  GET_USER: "GET_USER",
  LOGOUT: "LOGOUT",
  LOGIN: "LOGIN",
  REGISTER: "REGISTER"
} as const

export const ENTITY_ICONS: Record<string, string> = {
  EMAIL_ADDRESS: "📧",
  PERSON: "👤",
  PHONE_NUMBER: "📞",
  US_SSN: "🔢",
  CREDIT_CARD: "💳",
  API_KEY: "🔑",
  AWS_KEY: "☁️",
  GITHUB_TOKEN: "🐙",
  LOCATION: "📍",
  DATE_TIME: "📅",
  IP_ADDRESS: "🌐",
  URL: "🔗",
  DEFAULT: "🛡️"
}

export const ENTITY_COLORS: Record<string, string> = {
  EMAIL_ADDRESS: "#3b82f6",
  PERSON: "#8b5cf6",
  PHONE_NUMBER: "#10b981",
  US_SSN: "#ef4444",
  CREDIT_CARD: "#f59e0b",
  API_KEY: "#ec4899",
  AWS_KEY: "#f97316",
  GITHUB_TOKEN: "#6366f1",
  DEFAULT: "#6b7280"
}

export const BADGE_COLORS = {
  PII_DETECTED: "#f59e0b",
  CLEAR: "#10b981",
  ERROR: "#ef4444"
} as const

export const TOAST_DURATION_MS = 3000
export const BADGE_CLEAR_DELAY_MS = 10_000
