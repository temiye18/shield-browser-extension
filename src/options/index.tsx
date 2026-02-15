// Shield Extension Options Page
// Full-page settings: Account, Settings, About tabs

import { useEffect, useState } from "react"

import "~style.css"

import { MESSAGE_TYPES } from "~src/lib/constants"
import {
  getSettings,
  getUser,
  isAuthenticated,
  logout,
  setSettings
} from "~src/lib/storage"
import type { ExtensionSettings, UserInfo } from "~src/lib/storage"

type Tab = "account" | "settings" | "about"

function OptionsPage() {
  const [tab, setTab] = useState<Tab>("account")
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [user, setUser] = useState<UserInfo | null>(null)
  const [settings, setLocalSettings] = useState<ExtensionSettings | null>(null)

  // Auth form state
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [fullName, setFullName] = useState("")
  const [orgName, setOrgName] = useState("")
  const [authError, setAuthError] = useState("")
  const [authLoading, setAuthLoading] = useState(false)

  // Settings state

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const isAuthed = await isAuthenticated()
    setAuthed(isAuthed)
    if (isAuthed) {
      setUser(await getUser())
    }
    setLocalSettings(await getSettings())
  }

  // ── Auth Handlers ──

  async function handleAuth() {
    setAuthError("")
    setAuthLoading(true)

    try {
      const messageType = isLogin ? MESSAGE_TYPES.LOGIN : MESSAGE_TYPES.REGISTER
      const data = isLogin
        ? { email, password }
        : {
            email,
            password,
            full_name: fullName,
            organization_name: orgName || undefined
          }

      const response = await chrome.runtime.sendMessage({
        type: messageType,
        data
      })

      if (!response.success) {
        setAuthError(response.error || "Authentication failed")
        return
      }

      // Reload data
      await loadData()
      setEmail("")
      setPassword("")
      setFullName("")
      setOrgName("")
    } catch (err) {
      setAuthError("Connection error. Check your API endpoint in Settings.")
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleLogout() {
    await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.LOGOUT })
    await logout()
    setAuthed(false)
    setUser(null)
  }

  // ── Settings Handlers ──

  async function updateSetting(key: keyof ExtensionSettings, value: any) {
    if (!settings) return
    const updated = { ...settings, [key]: value }
    setLocalSettings(updated)
    await setSettings({ [key]: value })
  }

  // ── Render ──

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      <div className="max-w-2xl mx-auto p-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <span className="text-3xl">🛡️</span>
          <div>
            <h1 className="text-2xl font-bold">Shield Settings</h1>
            <p className="text-slate-400 text-sm">AI Data Privacy Protection</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-800/50 p-1 rounded-lg mb-6">
          {(["account", "settings", "about"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                tab === t
                  ? "bg-shield-600 text-white shadow"
                  : "text-slate-400 hover:text-white hover:bg-slate-700/50"
              }`}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
          {/* ── Account Tab ── */}
          {tab === "account" && authed === false && (
            <div className="max-w-sm mx-auto">
              <h2 className="text-lg font-semibold mb-4">
                {isLogin ? "Sign In" : "Create Account"}
              </h2>

              <div className="space-y-4">
                {!isLogin && (
                  <>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-shield-500 text-sm"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">
                        Organization (optional)
                      </label>
                      <input
                        type="text"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        className="w-full px-3 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-shield-500 text-sm"
                        placeholder="Acme Inc."
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-sm text-slate-400 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-shield-500 text-sm"
                    placeholder="you@company.com"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAuth()}
                      className="w-full px-3 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-shield-500 text-sm pr-10"
                      placeholder="Min 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                      title={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          className="w-5 h-5">
                          <path
                            fillRule="evenodd"
                            d="M3.28 2.22a.75.75 0 00-1.06 1.06l14.5 14.5a.75.75 0 101.06-1.06l-1.745-1.745A10.029 10.029 0 0018 10c0-4.478-3.891-8.124-9-8.124-2.192 0-4.22.652-5.918 1.772L3.28 2.22zm7.653 4.606a2.5 2.5 0 00-2.677 2.677l2.677-2.677zm3.176 3.177a4.004 4.004 0 01-1.353 3.998L8.68 9.928a4.002 4.002 0 014.075 4.075l.102.103a8.513 8.513 0 001.696-3.844.749.749 0 01.196-.262 1.34 1.34 0 01.448 2.053 10.016 10.016 0 01-7.85 3.951c-1.39 0-2.707-.282-3.906-.79l-.868-.868a8.532 8.532 0 001.774.534V10c0-.986.353-1.89.932-2.585l.592.592a2.49 2.49 0 00-.524 1.493 2.5 2.5 0 002.5 2.5c.571 0 1.096-.21 1.493-.524l.592.592a4.005 4.005 0 01-2.585-.932V10a2.5 2.5 0 012.35-2.495l1.09-1.09c.27-.27.712-.27.982 0l-1.732 1.732a3.991 3.991 0 000 1.52zm-1.579-3.793l1.83-1.83A9.98 9.98 0 009 1.876c-5.109 0-9 3.646-9 8.124 0 1.258.307 2.448.86 3.518l1.498-1.498A8.497 8.497 0 011.528 10a8.528 8.528 0 013.197-4.148 4.003 4.003 0 013.388-1.517z"
                            clipRule="evenodd"
                          />
                          <path d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781z" />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          className="w-5 h-5">
                          <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                          <path
                            fillRule="evenodd"
                            d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 8.142 2.383 9.336 6.404.187.625.187 1.288 0 1.912C18.142 14.617 14.257 17 10 17c-4.257 0-8.142-2.383-9.336-6.41zM2.501 10a8.504 8.504 0 0014.998 0A8.504 8.504 0 002.501 10z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-red-400 text-sm bg-red-400/10 px-3 py-2 rounded-lg">
                    {authError}
                  </p>
                )}

                <button
                  onClick={handleAuth}
                  disabled={authLoading || !email || !password}
                  className="w-full py-2.5 bg-shield-500 hover:bg-shield-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors text-sm flex items-center justify-center gap-2">
                  {authLoading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <span>
                        {isLogin ? "Signing in…" : "Creating account…"}
                      </span>
                    </>
                  ) : (
                    <span>{isLogin ? "Sign In" : "Create Account"}</span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setIsLogin(!isLogin)
                    setAuthError("")
                  }}
                  className="w-full text-center text-sm text-shield-400 hover:text-shield-300 transition-colors">
                  {isLogin
                    ? "Don't have an account? Create one"
                    : "Already have an account? Sign in"}
                </button>
              </div>
            </div>
          )}

          {tab === "account" && authed === true && user && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Account</h2>
              <div className="space-y-3">
                <InfoRow label="Email" value={user.email} />
                <InfoRow label="Name" value={user.full_name || "—"} />
                <InfoRow label="Role" value={user.role} />
                <InfoRow
                  label="Organization"
                  value={
                    user.organization_id
                      ? `ID: ${user.organization_id}`
                      : "None"
                  }
                />
              </div>
              <button
                onClick={handleLogout}
                className="mt-6 px-4 py-2 border border-red-500/50 text-red-400 hover:bg-red-500/10 rounded-lg text-sm transition-colors">
                Sign Out
              </button>
            </div>
          )}

          {tab === "account" && authed === null && (
            <div className="text-center text-slate-400 py-8">Loading...</div>
          )}

          {/* ── Settings Tab ── */}
          {tab === "settings" && settings && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold">Preferences</h2>

              <ToggleRow
                label="Show notifications"
                description="Alert when PII is detected and redacted"
                checked={settings.notifications_enabled}
                onChange={(v) => updateSetting("notifications_enabled", v)}
              />

              <ToggleRow
                label="Auto-redact prompts"
                description="Automatically replace PII without asking"
                checked={settings.auto_redact}
                onChange={(v) => updateSetting("auto_redact", v)}
              />

              <ToggleRow
                label="Show details in popup"
                description="Show redaction mapping in the extension popup"
                checked={settings.show_details_popup}
                onChange={(v) => updateSetting("show_details_popup", v)}
              />
            </div>
          )}

          {/* ── About Tab ── */}
          {tab === "about" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">About Shield</h2>
              <InfoRow label="Version" value="0.0.1" />
              <InfoRow label="Framework" value="Plasmo + React" />
              <p className="text-sm text-slate-400 leading-relaxed">
                Shield protects your privacy when using AI chatbots by detecting
                and redacting sensitive information like emails, phone numbers,
                SSNs, and API keys before they are sent to AI services.
              </p>
              <div className="flex flex-col gap-2 mt-4">
                <a
                  href="https://shield-privacy.com/privacy"
                  target="_blank"
                  className="text-shield-400 hover:text-shield-300 text-sm transition-colors">
                  Privacy Policy →
                </a>
                <a
                  href="https://shield-privacy.com/terms"
                  target="_blank"
                  className="text-shield-400 hover:text-shield-300 text-sm transition-colors">
                  Terms of Service →
                </a>
                <a
                  href="mailto:support@shield-privacy.com"
                  className="text-shield-400 hover:text-shield-300 text-sm transition-colors">
                  Support: support@shield-privacy.com
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Shared Components ──

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-700/30">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="text-sm text-white font-medium">{value}</span>
    </div>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onChange
}: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
          checked ? "bg-shield-500" : "bg-slate-600"
        }`}>
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  )
}

export default OptionsPage
