// Platform Registry — maps hostname to platform config

import {
  chatgptConfig,
  claudeConfig,
  copilotConfig,
  deepseekConfig,
  geminiConfig,
  huggingchatConfig,
  mistralConfig,
  perplexityConfig,
  poeConfig,
  youConfig
} from "./configs"
import { genericConfig } from "./generic"
import type { PlatformConfig } from "./types"

const ALL_PLATFORMS: PlatformConfig[] = [
  chatgptConfig,
  claudeConfig,
  geminiConfig,
  copilotConfig,
  perplexityConfig,
  deepseekConfig,
  mistralConfig,
  huggingchatConfig,
  poeConfig,
  youConfig
]

/**
 * Find the matching platform config for the current hostname.
 * Returns generic config if no known platform is matched.
 */
export function getPlatformForHost(hostname: string): PlatformConfig {
  for (const platform of ALL_PLATFORMS) {
    for (const pattern of platform.hostPatterns) {
      if (hostname === pattern || hostname.endsWith(`.${pattern}`)) {
        return platform
      }
    }
  }
  // Fallback to generic config for unknown platforms
  return { ...genericConfig, name: `Generic (${hostname})` }
}

/**
 * Get all host patterns for manifest permissions.
 */
export function getAllHostPatterns(): string[] {
  const patterns: string[] = []
  for (const platform of ALL_PLATFORMS) {
    for (const host of platform.hostPatterns) {
      patterns.push(`https://${host}/*`)
      patterns.push(`https://www.${host}/*`)
    }
  }
  return Array.from(new Set(patterns))
}

export { ALL_PLATFORMS }
export type { PlatformConfig }
