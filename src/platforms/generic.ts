import type { PlatformConfig } from "./types"

// Helper: Trigger events to ensure frameworks (React/Vue/etc) detect changes
function triggerEvents(el: Element) {
  el.dispatchEvent(new Event("input", { bubbles: true }))
  el.dispatchEvent(new Event("change", { bubbles: true }))
  el.dispatchEvent(new InputEvent("input", { bubbles: true, data: " " }))
}

// Helper: Set value on textarea
function setTextareaValue(el: HTMLTextAreaElement, text: string) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    "value"
  )?.set
  nativeInputValueSetter?.call(el, text)
  triggerEvents(el)
}

// Helper: Set text on contenteditable
function setContentEditableText(el: HTMLElement, text: string) {
  el.textContent = text
  triggerEvents(el)
}

export const genericConfig: PlatformConfig = {
  name: "Generic AI",
  hostPatterns: ["<all_urls>"], // Special pattern for registry fallback

  // NOTE: These selectors are now primarily used as fallbacks.
  // The multi-signal detection system (inputDetector.ts) is used first for generic platforms.
  inputSelector: `
    textarea[placeholder*="Ask" i],
    textarea[placeholder*="Message" i],
    textarea[placeholder*="Describe" i],
    textarea[placeholder*="Type" i],
    textarea[placeholder*="Chat" i],
    textarea[aria-label*="prompt" i],
    textarea[aria-label*="chat" i],
    textarea[aria-label*="message" i],
    div[contenteditable="true"],
    div[role="textbox"],
    div[class*="ProseMirror"],
    div[class*="editor"],
    div[class*="ql-editor"]
  `,

  sendButtonSelector: `
    button[type="submit"],
    button[aria-label*="Send" i],
    button[aria-label*="Submit" i],
    button[title*="Send" i],
    button[data-testid*="send" i],
    div[role="button"][aria-label*="Send" i]
  `,

  inputType: "textarea", // Default assumption, but logic handles both
  platformId: "generic",

  getText: (el) => {
    // Handle standard form inputs
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      return (el as HTMLTextAreaElement | HTMLInputElement).value
    }

    // Handle contenteditable (ProseMirror, Quill, etc.)
    // Use innerText to preserve line breaks as user sees them
    const text = (el as HTMLElement).innerText || el.textContent || ""
    return text.trim()
  },

  setText: (el, text) => {
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      // Standard form input
      setTextareaValue(el as HTMLTextAreaElement, text)
    } else {
      // Contenteditable element - handle common rich text editor structures
      const htmlEl = el as HTMLElement

      // Strategy 1: ProseMirror (ChatGPT, Claude) - has <p> inside
      const p = htmlEl.querySelector("p")
      if (p) {
        p.innerHTML = ""
        p.appendChild(document.createTextNode(text))
        triggerEvents(htmlEl)
        return
      }

      // Strategy 2: Quill editor (Gemini) - direct textContent
      if (htmlEl.classList.contains("ql-editor")) {
        htmlEl.textContent = text
        triggerEvents(htmlEl)
        return
      }

      // Strategy 3: Generic contenteditable
      setContentEditableText(htmlEl, text)
    }
  }
}
