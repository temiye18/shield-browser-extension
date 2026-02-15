// Shield Universal Content Script
// Runs on all supported AI chatbot pages

import type { PlasmoCSConfig } from "plasmo"

import { MESSAGE_TYPES, TOAST_DURATION_MS } from "~src/lib/constants"
import { getSettings, isAuthenticated } from "~src/lib/storage"
import { getPlatformForHost } from "~src/platforms/registry"
import type { PlatformConfig } from "~src/platforms/types"
import {
  findChatInput,
  findChatInputWithRetry,
  findLargestContentEditable
} from "~src/utils/inputDetector"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  run_at: "document_end"
}

// ── State ──

let platform: PlatformConfig | null = null
let detectedInput: HTMLElement | null = null // For multi-signal detection
let detectedSendButton: HTMLElement | null = null
let isProcessing = false
let skipNextInterception = false // prevents infinite loop on resubmit
let observer: MutationObserver | null = null

// ── Entry Point ──

async function init() {
  const hostname = window.location.hostname.replace(/^www\./, "")
  platform = getPlatformForHost(hostname)

  if (!platform) {
    console.log("[Shield] No platform config found for:", hostname)
    return
  }

  const isGeneric = platform.platformId === "generic"

  if (isGeneric) {
    console.log(`[Shield] Generic mode: using multi-signal detection on ${hostname}...`)
    // Use advanced heuristic detection for unknown platforms
    const result = await findChatInputWithRetry(8, 500) // 8 attempts × 500ms = 4s max

    if (!result.input || result.confidence < 40) {
      console.log(
        `[Shield] No chat input found (confidence: ${result.confidence}), aborting.`
      )
      return
    }

    console.log(
      `[Shield] Multi-signal detection succeeded: ${result.method}, confidence: ${result.confidence}%`
    )
    detectedInput = result.input
    detectedSendButton = result.sendButton
  } else {
    console.log(`[Shield] Activated on ${platform.name} (${hostname})`)
    // Known platforms use traditional selector-based approach
    await waitForElement(platform.inputSelector, 15_000)
  }

  console.log(
    `[Shield] Input found, initializing interceptor on ${platform.name}`
  )
  attachInterceptor()

  // Watch for SPA navigation / DOM changes (these sites are all SPAs)
  // Use debouncing to avoid excessive reattachment attempts
  let reattachTimer: NodeJS.Timeout | null = null

  observer = new MutationObserver(() => {
    if (reattachTimer) clearTimeout(reattachTimer)

    reattachTimer = setTimeout(async () => {
      const isGeneric = platform!.platformId === "generic"

      // Check if input still exists
      const currentInput = isGeneric
        ? detectedInput && document.body.contains(detectedInput)
        : document.querySelector(platform!.inputSelector)

      if (!currentInput && attached) {
        console.log("[Shield] Input element removed, resetting interceptor")
        attached = false
        listenerRefs = []

        // For generic platforms, try to re-detect
        if (isGeneric) {
          console.log("[Shield] Re-detecting input element...")
          const result = findChatInput()
          if (result.input && result.confidence > 40) {
            detectedInput = result.input
            detectedSendButton = result.sendButton
            console.log(
              `[Shield] Re-detection succeeded (confidence: ${result.confidence}%)`
            )
          }
        }
      }

      // Try to attach (will skip if already attached)
      attachInterceptor()
    }, 500) // Wait 500ms for DOM to stabilize
  })

  observer.observe(document.body, { childList: true, subtree: true })
}

// ── Wait for Element ──

function waitForElement(
  selector: string,
  timeout: number
): Promise<Element | null> {
  return new Promise((resolve) => {
    const el = document.querySelector(selector)
    if (el) return resolve(el)

    const obs = new MutationObserver(() => {
      const el = document.querySelector(selector)
      if (el) {
        obs.disconnect()
        resolve(el)
      }
    })
    obs.observe(document.body, { childList: true, subtree: true })

    setTimeout(() => {
      obs.disconnect()
      resolve(null)
    }, timeout)
  })
}

// ── Attach Interceptor ──

let attached = false
let listenerRefs: Array<{ target: EventTarget; type: string; handler: EventListener }> = []

function attachInterceptor() {
  if (!platform) return

  // Use multi-signal detection result for generic platforms, otherwise use selector
  const isGeneric = platform.platformId === "generic"
  const inputEl = isGeneric
    ? detectedInput
    : document.querySelector(platform.inputSelector)

  if (!inputEl) {
    console.log("[Shield] Input element not found, cannot attach")
    return
  }

  // Only attach once
  if (attached) return
  attached = true

  console.log(
    `[Shield] Interceptor attached on ${platform.name}`,
    isGeneric ? `(heuristic detection)` : `(selector-based)`
  )

  // === Enter Key Interception ===
  // Use capture phase to run BEFORE framework handlers
  const enterHandler = (e: Event) => {
    const ke = e as KeyboardEvent
    if (ke.key === "Enter" && !ke.shiftKey && !ke.isComposing) {
      handleSubmit(e, inputEl)
    }
  }

  inputEl.addEventListener("keydown", enterHandler, { capture: true })
  listenerRefs.push({ target: inputEl, type: "keydown", handler: enterHandler })

  // Also intercept at document level as backup
  document.addEventListener("keydown", enterHandler, { capture: true })
  listenerRefs.push({ target: document, type: "keydown", handler: enterHandler })

  // === Button Click Interception ===
  // Document-level capture to catch dynamically added buttons
  const clickHandler = (e: Event) => {
    if (!platform) return

    const target = e.target as HTMLElement

    // For generic platforms with detected send button, check specific element
    const isGeneric = platform.platformId === "generic"
    if (isGeneric && detectedSendButton) {
      if (target === detectedSendButton || detectedSendButton.contains(target)) {
        console.log("[Shield] Detected send button clicked")
        handleSubmit(e, inputEl)
        return
      }
    }

    // For known platforms or generic fallback, use selector matching
    const sendBtn = target.closest(platform.sendButtonSelector)
    if (sendBtn) {
      handleSubmit(e, inputEl)
    }
  }

  document.addEventListener("click", clickHandler, { capture: true })
  listenerRefs.push({ target: document, type: "click", handler: clickHandler })

  // === Form Submit Interception ===
  // Some sites use form submission
  const submitHandler = (e: Event) => {
    if (!platform) return
    // Check if the form contains our input element
    const form = e.target as HTMLFormElement
    if (form.contains(inputEl)) {
      handleSubmit(e, inputEl)
    }
  }

  document.addEventListener("submit", submitHandler, { capture: true })
  listenerRefs.push({ target: document, type: "submit", handler: submitHandler })
}

// ── Handle Submit ──

async function handleSubmit(event: Event, inputEl: Element) {
  // Skip if already handled by Shield
  if ((event as any).__shieldHandled && !skipNextInterception) {
    console.log("[Shield] Event already handled")
    return
  }

  // Skip if this is our own programmatic resubmission
  if (skipNextInterception) {
    console.log("[Shield] Skipping interception (programmatic resubmit)")
    skipNextInterception = false
    return
  }

  // Already processing a scan — prevent duplicate processing
  if (isProcessing || !platform) {
    if (isProcessing) {
      console.log("[Shield] Already processing, preventing submission")
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
    }
    return
  }

  const text = platform.getText(inputEl)
  if (!text || text.trim().length === 0) {
    console.log("[Shield] Empty input, allowing through")
    return
  }

  // Check auth — if not logged in, fail open
  const authed = await isAuthenticated()
  if (!authed) {
    console.log("[Shield] scan skipped: user not authenticated")
    return
  }

  // Check settings — if auto-redact disabled, fail open
  const settings = await getSettings()
  if (!settings.auto_redact) {
    console.log("[Shield] scan skipped: auto-redact disabled")
    return
  }

  // ── CRITICAL: Stop the original submission ──
  // Use every method available to prevent submission
  event.preventDefault()
  event.stopPropagation()
  event.stopImmediatePropagation()

  // Mark event as handled
  ;(event as any).__shieldHandled = true

  // Immediately clear the input field as belt-and-suspenders
  // Even if framework handlers fire, there's nothing to submit
  const originalText = text
  platform.setText(inputEl, "")

  // Force visual update
  inputEl.dispatchEvent(new Event("input", { bubbles: true }))

  isProcessing = true

  try {
    console.log("[Shield] Scanning prompt...", originalText.substring(0, 50))

    // Send to background worker for scanning
    const response = await chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.SCAN_PROMPT,
      data: {
        text: originalText,
        platform: platform.platformId
      }
    })

    if (!response?.success) {
      console.warn("[Shield] Scan failed, sending original:", response?.error)
      // Fail open — put original text back and send
      await resubmit(inputEl, originalText)
      return
    }

    const scanData = response.data

    if (scanData.safe) {
      // No PII — send original text
      console.log("[Shield] Prompt is clean, sending original")
      await resubmit(inputEl, originalText)
    } else {
      // PII detected — send redacted text instead
      const count = scanData.entities.length
      console.log(`[Shield] ${count} PII item(s) detected, sending redacted`)
      showToast(count)
      await resubmit(inputEl, scanData.redacted_text)
    }
  } catch (err) {
    console.error("[Shield] Interception error:", err)
    // Fail open — send original
    await resubmit(inputEl, originalText)
  } finally {
    isProcessing = false
  }
}

// ── Resubmit ──

async function resubmit(inputEl: Element, text: string) {
  if (!platform) return

  console.log("[Shield] Resubmitting with text:", text.substring(0, 50) + "...")

  // Set the flag BEFORE any actions
  skipNextInterception = true

  // Put the (possibly redacted) text into the input
  platform.setText(inputEl, text)

  // Wait longer for React/Vue to process the state update
  // Modern frameworks need time to reconcile virtual DOM
  await sleep(100)

  // Trigger input events again to ensure framework state sync
  inputEl.dispatchEvent(new Event("input", { bubbles: true }))
  inputEl.dispatchEvent(new Event("change", { bubbles: true }))

  await sleep(200) // Total 300ms delay

  // Find and click send button with retry logic
  let attempts = 0
  const maxAttempts = 3

  while (attempts < maxAttempts) {
    const sendBtn = document.querySelector(
      platform.sendButtonSelector
    ) as HTMLElement

    if (sendBtn && !sendBtn.hasAttribute("disabled")) {
      console.log("[Shield] Clicking send button")
      sendBtn.click()

      // Give time for click to register before resetting flag
      await sleep(500)
      skipNextInterception = false
      return
    }

    // Button not found or disabled, wait and retry
    console.log(`[Shield] Send button not ready, attempt ${attempts + 1}/${maxAttempts}`)
    attempts++
    await sleep(200)
  }

  // Fallback: Simulate Enter key press
  console.log("[Shield] Fallback: simulating Enter key")
  const enterEvent = new KeyboardEvent("keydown", {
    key: "Enter",
    code: "Enter",
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: false,
    composed: true
  })

  inputEl.dispatchEvent(enterEvent)

  // Also try the document (some sites listen at document level)
  document.dispatchEvent(enterEvent)

  // Reset flag after fallback
  await sleep(500)
  skipNextInterception = false
}

// ── Toast Notification ──

function showToast(entityCount: number) {
  // Remove any existing toast
  const existing = document.getElementById("shield-toast")
  if (existing) existing.remove()

  const toast = document.createElement("div")
  toast.id = "shield-toast"
  toast.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 99999;
      background: linear-gradient(135deg, #0ea5e9, #0369a1);
      color: white;
      padding: 12px 20px;
      border-radius: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      display: flex;
      align-items: center;
      gap: 8px;
      animation: shieldSlideIn 0.3s ease-out;
      backdrop-filter: blur(8px);
    ">
      <span style="font-size: 18px;">🛡️</span>
      <span>${entityCount} item${entityCount > 1 ? "s" : ""} redacted</span>
    </div>
    <style>
      @keyframes shieldSlideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    </style>
  `
  document.body.appendChild(toast)

  setTimeout(() => {
    toast.style.transition = "opacity 0.3s ease-out"
    toast.style.opacity = "0"
    setTimeout(() => toast.remove(), 300)
  }, TOAST_DURATION_MS)
}

// ── Shield Status Indicator ──

function showShieldActive() {
  // Remove any existing indicator
  const existing = document.getElementById("shield-active-indicator")
  if (existing) existing.remove()

  const indicator = document.createElement("div")
  indicator.id = "shield-active-indicator"
  indicator.innerHTML = `
    <div style="
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 99998;
      background: rgba(14, 165, 233, 0.1);
      backdrop-filter: blur(8px);
      color: #0ea5e9;
      padding: 8px 12px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 12px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 6px;
      border: 1px solid rgba(14, 165, 233, 0.3);
      animation: shieldFadeIn 0.3s ease-out;
    ">
      <span style="font-size: 14px;">🛡️</span>
      <span>Shield Active</span>
    </div>
    <style>
      @keyframes shieldFadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    </style>
  `
  document.body.appendChild(indicator)

  // Auto-hide after 3 seconds
  setTimeout(() => {
    if (indicator.parentNode) {
      indicator.style.transition = "opacity 0.3s ease-out"
      indicator.style.opacity = "0"
      setTimeout(() => indicator.remove(), 300)
    }
  }, 3000)
}

// ── Helpers ──

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ── Start ──

init()
  .then(() => {
    if (platform && !platform.platformId.includes("generic")) {
      showShieldActive()
    }
  })
  .catch((err) => console.error("[Shield] Init error:", err))
