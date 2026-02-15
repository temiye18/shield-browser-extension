/**
 * Multi-Signal Chat Input Detector
 *
 * Uses a scoring system combining multiple signals to reliably find
 * the main chat input element on any AI chatbot platform.
 */

export interface DetectionCandidate {
  element: HTMLElement
  score: number
  signals: string[] // For debugging which signals matched
}

export interface DetectionResult {
  input: HTMLElement | null
  sendButton: HTMLElement | null
  confidence: number // 0-100
  method: string // Which detection method succeeded
}

/**
 * Find the chat input using multi-signal heuristic detection.
 * Scores elements based on placeholder, ARIA labels, size, position, etc.
 */
export function findChatInput(): DetectionResult {
  const candidates: DetectionCandidate[] = []

  // Step 1: Find ALL potential input elements
  const allInputs = document.querySelectorAll<HTMLElement>(`
    textarea,
    input[type="text"],
    div[contenteditable="true"],
    div[role="textbox"],
    [aria-label*="message" i],
    [aria-label*="chat" i],
    [placeholder]
  `)

  // Step 2: Score each candidate
  allInputs.forEach((el) => {
    let score = 0
    const signals: string[] = []

    // Signal 1: Placeholder text (high value!)
    const placeholder =
      el.getAttribute("placeholder") ||
      el.getAttribute("aria-placeholder") ||
      el.getAttribute("data-placeholder") ||
      ""

    if (placeholder) {
      const placeholderLower = placeholder.toLowerCase()
      if (
        /ask|message|chat|prompt|type|send|talk|search|enter|describe/i.test(
          placeholder
        )
      ) {
        score += 35
        signals.push(`placeholder:"${placeholder.substring(0, 20)}"`)
      }
    }

    // Signal 2: ARIA labels
    const ariaLabel = el.getAttribute("aria-label") || ""
    if (ariaLabel) {
      if (/message|chat|prompt|input|compose|text/i.test(ariaLabel)) {
        score += 30
        signals.push(`aria-label:"${ariaLabel.substring(0, 20)}"`)
      }
    }

    // Signal 3: ID/Class names
    const id = el.id || ""
    const className = el.className || ""
    const idAndClass = `${id} ${className}`.toLowerCase()

    if (/chat|message|prompt|input|composer|editor|textarea/i.test(idAndClass)) {
      score += 20
      signals.push("id/class:chat-related")
    }

    // Signal 4: Size (chat inputs are usually reasonably large)
    const rect = el.getBoundingClientRect()
    if (rect.width > 200 && rect.height > 30) {
      score += 20
      signals.push(`size:${Math.round(rect.width)}x${Math.round(rect.height)}`)
    }

    // Bonus for very large inputs
    if (rect.width > 400) {
      score += 10
      signals.push("size:large-width")
    }

    // Signal 5: Position (chat inputs usually at bottom 40% of page)
    const viewportHeight = window.innerHeight
    if (rect.bottom > viewportHeight * 0.5) {
      score += 20
      signals.push("position:bottom-half")
    }

    // Extra bonus if in bottom 25%
    if (rect.bottom > viewportHeight * 0.75) {
      score += 15
      signals.push("position:bottom-quarter")
    }

    // Signal 6: Visibility (must be visible)
    if (rect.height > 0 && rect.width > 0) {
      score += 15
      signals.push("visible:true")
    } else {
      score -= 50 // Heavily penalize invisible elements
      signals.push("visible:false")
    }

    // Signal 7: Currently focused or has autofocus
    if (document.activeElement === el || el.hasAttribute("autofocus")) {
      score += 30
      signals.push("focus:true")
    }

    // Signal 8: Inside a form
    const form = el.closest("form")
    if (form) {
      score += 15
      signals.push("in-form:true")
    }

    // Signal 9: Has associated submit button nearby
    const parent = el.parentElement
    if (parent) {
      const nearbyButton = parent.querySelector(
        'button[type="submit"], button[aria-label*="send" i], button[aria-label*="submit" i]'
      )
      if (nearbyButton) {
        score += 25
        signals.push("has-submit-button:true")
      }
    }

    // Signal 10: Content editable with specific classes (ProseMirror, Quill, etc.)
    if (el.hasAttribute("contenteditable")) {
      if (/prosemirror|ql-editor|editor|rich-text/i.test(className)) {
        score += 25
        signals.push("contenteditable:rich-editor")
      } else {
        score += 10
        signals.push("contenteditable:true")
      }
    }

    // Signal 11: Role="textbox"
    if (el.getAttribute("role") === "textbox") {
      score += 20
      signals.push("role:textbox")
    }

    // Penalty: If it looks like a search bar or comment box
    const suspiciousPatterns = /search|filter|comment(?!-composer)|reply|note|title/i
    if (suspiciousPatterns.test(idAndClass) || suspiciousPatterns.test(placeholder)) {
      score -= 15
      signals.push("penalty:suspicious-pattern")
    }

    // Only add to candidates if score is positive
    if (score > 0) {
      candidates.push({ element: el, score, signals })
    }
  })

  // Step 3: Sort by score (highest first)
  candidates.sort((a, b) => b.score - a.score)

  // Debug logging
  if (candidates.length > 0) {
    console.log("[Shield] Input detection candidates:", candidates.slice(0, 3))
  }

  // Step 4: Return best candidate
  if (candidates.length === 0) {
    return {
      input: null,
      sendButton: null,
      confidence: 0,
      method: "none"
    }
  }

  const winner = candidates[0]
  const confidence = Math.min(100, winner.score)

  // Step 5: Try to find send button near the input
  const sendButton = findSendButton(winner.element)

  return {
    input: winner.element,
    sendButton,
    confidence,
    method: `multi-signal (score: ${winner.score}, signals: ${winner.signals.join(", ")})`
  }
}

/**
 * Find send button associated with the input element.
 * Looks in parent container and nearby siblings.
 */
function findSendButton(inputElement: HTMLElement): HTMLElement | null {
  // Strategy 1: Look in parent container
  const container =
    inputElement.closest("form") ||
    inputElement.closest("div[class*='input']") ||
    inputElement.closest("div[class*='composer']") ||
    inputElement.parentElement

  if (container) {
    // Try multiple button selectors
    const buttonSelectors = [
      'button[type="submit"]',
      'button[aria-label*="send" i]',
      'button[aria-label*="submit" i]',
      'button[title*="send" i]',
      'button[data-testid*="send" i]',
      'button svg[class*="send"]',
      'button svg[data-icon*="send"]',
      'div[role="button"][aria-label*="send" i]',
      "button:last-of-type" // Fallback: last button in container
    ]

    for (const selector of buttonSelectors) {
      const btn = container.querySelector<HTMLElement>(selector)
      if (btn && isVisible(btn)) {
        console.log(`[Shield] Found send button via: ${selector}`)
        return btn
      }
    }
  }

  // Strategy 2: Look for button with send icon (visual heuristic)
  const allButtons = document.querySelectorAll<HTMLElement>(
    "button, div[role='button']"
  )
  for (const btn of allButtons) {
    const rect = btn.getBoundingClientRect()
    const inputRect = inputElement.getBoundingClientRect()

    // Button should be near the input (within 200px horizontally)
    const horizontalDistance = Math.abs(rect.left - inputRect.right)
    const verticalOverlap =
      rect.top < inputRect.bottom && rect.bottom > inputRect.top

    if (horizontalDistance < 200 && verticalOverlap && isVisible(btn)) {
      // Check if it has a send icon
      const svg = btn.querySelector("svg")
      if (svg) {
        const svgHTML = svg.outerHTML.toLowerCase()
        if (
          svgHTML.includes("send") ||
          svgHTML.includes("arrow") ||
          svgHTML.includes("submit")
        ) {
          console.log("[Shield] Found send button via icon proximity")
          return btn
        }
      }
    }
  }

  console.log("[Shield] No send button found")
  return null
}

/**
 * Check if element is visible in viewport
 */
function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect()
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.top < window.innerHeight &&
    rect.bottom > 0
  )
}

/**
 * Find chat input with retry logic using MutationObserver.
 * Useful for dynamic content that loads after page load.
 */
export function findChatInputWithRetry(
  maxAttempts = 10,
  intervalMs = 500
): Promise<DetectionResult> {
  return new Promise((resolve) => {
    let attempts = 0

    const tryDetection = () => {
      attempts++
      const result = findChatInput()

      if (result.input && result.confidence > 40) {
        console.log(
          `[Shield] Found input on attempt ${attempts} (confidence: ${result.confidence})`
        )
        resolve(result)
        return true
      }

      if (attempts >= maxAttempts) {
        console.log(`[Shield] Giving up after ${attempts} attempts`)
        resolve(result) // Return best effort result
        return true
      }

      return false
    }

    // Try immediately
    if (tryDetection()) return

    // Set up interval-based retries
    const intervalId = setInterval(() => {
      if (tryDetection()) {
        clearInterval(intervalId)
      }
    }, intervalMs)

    // Also watch for DOM changes (faster detection)
    const observer = new MutationObserver(() => {
      if (tryDetection()) {
        observer.disconnect()
        clearInterval(intervalId)
      }
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
  })
}

/**
 * Find largest contenteditable element (visual heuristic fallback)
 */
export function findLargestContentEditable(): HTMLElement | null {
  const editables = document.querySelectorAll<HTMLElement>(
    '[contenteditable="true"]'
  )
  let largest: HTMLElement | null = null
  let maxArea = 0

  editables.forEach((el) => {
    const rect = el.getBoundingClientRect()
    const area = rect.width * rect.height

    if (area > maxArea && isVisible(el)) {
      maxArea = area
      largest = el
    }
  })

  if (largest) {
    console.log(
      `[Shield] Fallback: Found largest contenteditable (${Math.round(maxArea)}px²)`
    )
  }

  return largest
}
