// Shield Extension Popup
// Shows auth state, recent scan results, and quick stats

import { useEffect, useState } from "react"

import { ENTITY_ICONS } from "~src/lib/constants"
import {
  getLastScanResult,
  getStats,
  getUser,
  isAuthenticated
} from "~src/lib/storage"
import type { ScanResult, UserInfo } from "~src/lib/storage"

// ── Inline Styles (no Tailwind in popup context) ──

const colors = {
  bg1: "#0f172a",
  bg2: "#1e293b",
  bg3: "#334155",
  surface: "rgba(30, 41, 59, 0.5)",
  surfaceBorder: "rgba(51, 65, 85, 0.5)",
  text: "#f8fafc",
  textMuted: "#94a3b8",
  textDim: "#64748b",
  shield: "#0ea5e9",
  shieldDark: "#0284c7",
  shieldMuted: "rgba(14, 165, 233, 0.15)",
  emerald: "#34d399",
  emeraldBg: "rgba(52, 211, 153, 0.12)",
  amber: "#fbbf24",
  amberBg: "rgba(251, 191, 36, 0.10)",
  amberBorder: "rgba(251, 191, 36, 0.30)",
  red: "#f87171",
  divider: "rgba(51, 65, 85, 0.4)"
}

const styles = {
  container: {
    width: 380,
    minHeight: 320,
    background: `linear-gradient(135deg, ${colors.bg1} 0%, ${colors.bg2} 50%, ${colors.bg1} 100%)`,
    color: colors.text,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
    padding: 20,
    boxSizing: "border-box" as const
  },
  containerCentered: {
    width: 380,
    minHeight: 320,
    background: `linear-gradient(135deg, ${colors.bg1} 0%, ${colors.bg2} 50%, ${colors.bg1} 100%)`,
    color: colors.text,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
    padding: 24,
    boxSizing: "border-box" as const,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    gap: 16
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: 8
  },
  logo: { fontSize: 22 },
  brandName: { fontWeight: 700, fontSize: 17, letterSpacing: "-0.01em" },
  email: {
    fontSize: 11,
    color: colors.textDim,
    maxWidth: 150,
    overflow: "hidden" as const,
    textOverflow: "ellipsis" as const,
    whiteSpace: "nowrap" as const
  },
  card: {
    background: colors.surface,
    border: `1px solid ${colors.surfaceBorder}`,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12
  },
  btnPrimary: {
    width: "100%",
    padding: "11px 16px",
    background: `linear-gradient(135deg, ${colors.shield}, ${colors.shieldDark})`,
    color: "#fff",
    border: "none",
    borderRadius: 10,
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
    transition: "opacity 0.2s"
  },
  btnOutline: {
    width: "100%",
    padding: "10px 16px",
    background: "transparent",
    color: colors.shield,
    border: `1px solid ${colors.surfaceBorder}`,
    borderRadius: 10,
    fontSize: 13,
    cursor: "pointer",
    transition: "all 0.2s",
    marginTop: 12
  },
  btnLink: {
    background: "none",
    border: "none",
    color: colors.shield,
    fontSize: 13,
    cursor: "pointer",
    padding: 0
  },
  statsRow: {
    display: "flex",
    gap: 12,
    marginTop: 16
  },
  statCard: {
    flex: 1,
    background: colors.surface,
    border: `1px solid ${colors.surfaceBorder}`,
    borderRadius: 10,
    padding: "12px 8px",
    textAlign: "center" as const
  },
  statValue: {
    fontSize: 20,
    fontWeight: 700,
    lineHeight: 1.2
  },
  statLabel: {
    fontSize: 11,
    color: colors.textDim,
    marginTop: 2
  },
  badge: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12
  },
  entityRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "8px 12px",
    background: colors.surface,
    borderRadius: 8,
    marginBottom: 6
  },
  entityLeft: {
    display: "flex",
    alignItems: "center",
    gap: 8
  },
  entityCount: {
    fontSize: 11,
    background: colors.bg3,
    color: colors.textMuted,
    padding: "2px 8px",
    borderRadius: 99
  },
  detailRow: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 11,
    padding: "5px 10px",
    background: "rgba(15, 23, 42, 0.4)",
    borderRadius: 6,
    marginBottom: 4
  },
  settingsIcon: {
    background: "none",
    border: "none",
    color: colors.textDim,
    fontSize: 16,
    cursor: "pointer",
    padding: 4,
    borderRadius: 6,
    transition: "color 0.2s"
  }
}

// ── Main Component ──

function ShieldPopup() {
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [user, setUser] = useState<UserInfo | null>(null)
  const [lastScan, setLastScan] = useState<ScanResult | null>(null)
  const [stats, setStats] = useState({
    prompts_scanned_today: 0,
    pii_detected_today: 0
  })
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const isAuthed = await isAuthenticated()
    setAuthed(isAuthed)
    if (isAuthed) {
      setUser(await getUser())
      setLastScan(await getLastScanResult())
      setStats(await getStats())
    }
  }

  // -- Not Logged In --
  if (authed === false) {
    return (
      <div style={styles.containerCentered}>
        <div style={{ fontSize: 40 }}>🛡️</div>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>
            Shield
          </h1>
          <p style={{ color: colors.textMuted, fontSize: 13, margin: 0 }}>
            Sign in to protect your AI conversations
          </p>
        </div>
        <button
          style={styles.btnPrimary}
          onClick={() => chrome.runtime.openOptionsPage()}
          onMouseOver={(e) => (e.currentTarget.style.opacity = "0.9")}
          onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}>
          Sign In
        </button>
        <button
          style={styles.btnLink}
          onClick={() => chrome.runtime.openOptionsPage()}>
          Create Account
        </button>
      </div>
    )
  }

  // -- Loading --
  if (authed === null) {
    return (
      <div style={styles.containerCentered}>
        <div style={{ color: colors.textMuted, fontSize: 14 }}>Loading...</div>
      </div>
    )
  }

  // -- Logged In, No Recent Scan --
  if (!lastScan) {
    return (
      <div style={styles.container}>
        <PopupHeader user={user} />
        <div style={{ textAlign: "center", marginTop: 32 }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>✨</div>
          <p
            style={{
              fontWeight: 600,
              color: colors.text,
              margin: "0 0 6px",
              fontSize: 15
            }}>
            No activity yet
          </p>
          <p
            style={{
              color: colors.textDim,
              fontSize: 13,
              margin: 0,
              lineHeight: 1.5
            }}>
            Use ChatGPT, Claude, Gemini, or any supported AI to see Shield in
            action
          </p>
        </div>
        <StatsBar stats={stats} />
      </div>
    )
  }

  // -- Logged In, Recent Scan (Safe) --
  if (lastScan.safe) {
    return (
      <div style={styles.container}>
        <PopupHeader user={user} />
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: colors.emeraldBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              fontSize: 26
            }}>
            ✅
          </div>
          <p
            style={{
              color: colors.emerald,
              fontWeight: 600,
              fontSize: 17,
              margin: "0 0 4px"
            }}>
            All Clear
          </p>
          <p style={{ color: colors.textMuted, fontSize: 13, margin: 0 }}>
            No sensitive data in last prompt
          </p>
        </div>
        <StatsBar stats={stats} />
        <DashboardButton />
      </div>
    )
  }

  // -- Logged In, PII Detected --
  const entityGroups = groupEntities(lastScan.entities)

  return (
    <div style={styles.container}>
      <PopupHeader user={user} />

      {/* Warning Badge */}
      <div
        style={{
          ...styles.badge,
          background: colors.amberBg,
          border: `1px solid ${colors.amberBorder}`
        }}>
        <span style={{ fontSize: 20 }}>⚠️</span>
        <div>
          <p
            style={{
              color: colors.amber,
              fontWeight: 600,
              fontSize: 13,
              margin: 0
            }}>
            {lastScan.entities.length} item
            {lastScan.entities.length > 1 ? "s" : ""} redacted
          </p>
          <p style={{ color: colors.textDim, fontSize: 11, margin: "2px 0 0" }}>
            in last prompt • {lastScan.platform}
          </p>
        </div>
      </div>

      {/* Entity Breakdown */}
      <div>
        {Object.entries(entityGroups).map(([type, count]) => (
          <div key={type} style={styles.entityRow}>
            <div style={styles.entityLeft}>
              <span>{ENTITY_ICONS[type] || ENTITY_ICONS.DEFAULT}</span>
              <span style={{ fontSize: 13, color: colors.textMuted }}>
                {formatEntityType(type)}
              </span>
            </div>
            <span style={styles.entityCount}>{count}</span>
          </div>
        ))}
      </div>

      {/* Details Toggle */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        style={{ ...styles.btnLink, marginTop: 8, fontSize: 12 }}>
        {showDetails ? "▾ Hide details" : "▸ Show details"}
      </button>

      {showDetails && (
        <div
          style={{ marginTop: 8, maxHeight: 140, overflowY: "auto" as const }}>
          {Object.entries(lastScan.redaction_mapping).map(
            ([original, redacted]) => (
              <div key={original} style={styles.detailRow}>
                <span
                  style={{
                    color: colors.red,
                    textDecoration: "line-through",
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap" as const
                  }}>
                  {original}
                </span>
                <span style={{ color: colors.textDim }}>→</span>
                <span
                  style={{
                    color: colors.emerald,
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap" as const
                  }}>
                  {redacted}
                </span>
              </div>
            )
          )}
        </div>
      )}

      <StatsBar stats={stats} />
      <DashboardButton />
    </div>
  )
}

// ── Sub-components ──

function PopupHeader({ user }: { user: UserInfo | null }) {
  return (
    <div style={styles.header}>
      <div style={styles.headerLeft}>
        <span style={styles.logo}>🛡️</span>
        <span style={styles.brandName}>Shield</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {user && <span style={styles.email}>{user.email}</span>}
        <button
          style={styles.settingsIcon}
          onClick={() => chrome.runtime.openOptionsPage()}
          title="Settings">
          ⚙️
        </button>
      </div>
    </div>
  )
}

function StatsBar({
  stats
}: {
  stats: { prompts_scanned_today: number; pii_detected_today: number }
}) {
  return (
    <div style={styles.statsRow}>
      <div style={styles.statCard}>
        <p style={{ ...styles.statValue, color: colors.text, margin: 0 }}>
          {stats.prompts_scanned_today}
        </p>
        <p style={{ ...styles.statLabel, margin: 0 }}>scanned today</p>
      </div>
      <div style={styles.statCard}>
        <p style={{ ...styles.statValue, color: colors.amber, margin: 0 }}>
          {stats.pii_detected_today}
        </p>
        <p style={{ ...styles.statLabel, margin: 0 }}>PII detected</p>
      </div>
    </div>
  )
}

function DashboardButton() {
  return (
    <button
      onClick={() =>
        window.open("https://shield-dashboard.vercel.app", "_blank")
      }
      style={styles.btnOutline}
      onMouseOver={(e) => {
        e.currentTarget.style.borderColor = colors.shield
        e.currentTarget.style.color = colors.text
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.borderColor = colors.surfaceBorder
        e.currentTarget.style.color = colors.shield
      }}>
      View Dashboard →
    </button>
  )
}

// ── Helpers ──

function groupEntities(
  entities: ScanResult["entities"]
): Record<string, number> {
  const groups: Record<string, number> = {}
  for (const e of entities) {
    groups[e.type] = (groups[e.type] || 0) + 1
  }
  return groups
}

function formatEntityType(type: string): string {
  return type
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export default ShieldPopup
