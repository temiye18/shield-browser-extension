import type { PlatformConfig } from "./types"

// Helper: Trigger React-compatible input events
function triggerReactInput(el: Element) {
  el.dispatchEvent(new Event("input", { bubbles: true }))
  el.dispatchEvent(new Event("change", { bubbles: true }))
}

// Helper: Set value on a textarea and fire events
function setTextareaValue(el: Element, text: string) {
  const textarea = el as HTMLTextAreaElement
  // Use native setter to bypass React's synthetic event system
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    "value"
  )?.set
  nativeInputValueSetter?.call(textarea, text)
  triggerReactInput(textarea)
}

// Helper: Set textContent on a contenteditable and fire events
function setContentEditableText(el: Element, text: string) {
  const div = el as HTMLElement
  div.textContent = text
  triggerReactInput(div)
  // Also dispatch 'input' for frameworks that listen on it
  div.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }))
}

// Helper: Get text from contenteditable, preserving newlines
function getContentEditableText(el: Element): string {
  // innerText preserves newlines shown to user
  return (el as HTMLElement).innerText || el.textContent || ""
}

// ─── ChatGPT ───

export const chatgptConfig: PlatformConfig = {
  name: "ChatGPT",
  hostPatterns: ["chatgpt.com", "chat.openai.com"],
  inputSelector: [
    // Modern ChatGPT (2024+)
    '#prompt-textarea',
    'div[contenteditable="true"]#prompt-textarea',
    'div.ProseMirror[contenteditable="true"]',
    // Fallback selectors
    'textarea[data-id]',
    'div[role="textbox"]',
    'div[contenteditable="true"][data-testid*="composer"]',
    // Very generic fallback for ChatGPT
    'main textarea',
    'main div[contenteditable="true"]'
  ].join(", "),
  sendButtonSelector: [
    // Modern send button
    'button[data-testid="send-button"]',
    'button[data-testid="fruitjuice-send-button"]',
    'button[aria-label*="Send"]',
    // Icon-based detection
    'button svg[class*="send"]',
    'button path[d*="M.5 1.163"]', // ChatGPT's send icon path
    // Position-based fallback
    'form button[type="button"]:last-of-type',
    'button[class*="send"]'
  ].join(", "),
  inputType: "contenteditable",
  platformId: "chatgpt",
  getText: (el) => {
    if (el.tagName === "TEXTAREA") return (el as HTMLTextAreaElement).value
    return getContentEditableText(el)
  },
  setText: (el, text) => {
    if (el.tagName === "TEXTAREA") {
      setTextareaValue(el, text)
    } else {
      // ChatGPT uses ProseMirror — need to update the paragraph inside
      const p = el.querySelector("p")
      if (p) {
        // Clear all children first
        p.innerHTML = ""
        // Set as text node to avoid HTML injection
        p.appendChild(document.createTextNode(text))
      } else {
        // Fallback to direct text content
        el.innerHTML = ""
        el.appendChild(document.createTextNode(text))
      }
      triggerReactInput(el)
    }
  }
}

// ─── Claude ───

export const claudeConfig: PlatformConfig = {
  name: "Claude",
  hostPatterns: ["claude.ai"],
  inputSelector: [
    // Modern Claude (2024+)
    'div.ProseMirror[contenteditable="true"]',
    '[contenteditable="true"][data-placeholder]',
    'div[role="textbox"]',
    // Fallback
    'div[contenteditable="true"]',
    'fieldset div[contenteditable="true"]'
  ].join(", "),
  sendButtonSelector: [
    'button[aria-label="Send Message"]',
    'button[aria-label*="Send"]',
    'button[data-testid="send-button"]',
    // Icon-based fallback
    'button svg[class*="send"]',
    // Position-based
    'fieldset button:last-of-type',
    'form button[type="button"]'
  ].join(", "),
  inputType: "contenteditable",
  platformId: "claude",
  getText: getContentEditableText,
  setText: (el, text) => {
    const p = el.querySelector("p")
    if (p) {
      // Clear and set text safely
      p.innerHTML = ""
      p.appendChild(document.createTextNode(text))
    } else {
      el.innerHTML = ""
      el.appendChild(document.createTextNode(text))
    }
    triggerReactInput(el)
  }
}

// ─── Google Gemini ───

export const geminiConfig: PlatformConfig = {
  name: "Gemini",
  hostPatterns: ["gemini.google.com"],
  inputSelector:
    '.ql-editor[contenteditable="true"], div[contenteditable="true"][aria-label*="prompt"], rich-textarea .ql-editor, div[role="textbox"]',
  sendButtonSelector:
    'button[aria-label="Send message"], button.send-button, button[mat-icon-button][aria-label*="Send"], button[aria-label*="submitting"]',
  inputType: "contenteditable",
  platformId: "gemini",
  getText: getContentEditableText,
  setText: (el, text) => {
    const p = el.querySelector("p")
    if (p) {
      p.textContent = text
    } else {
      setContentEditableText(el, text)
    }
    triggerReactInput(el)
  }
}

// ─── Microsoft Copilot ───

export const copilotConfig: PlatformConfig = {
  name: "Copilot",
  hostPatterns: ["copilot.microsoft.com", "www.bing.com"],
  inputSelector:
    'textarea#userInput, textarea[placeholder*="Message"], #searchbox textarea',
  sendButtonSelector: 'button[aria-label="Submit"], button[aria-label="Send"]',
  inputType: "textarea",
  platformId: "copilot",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}

// ─── Perplexity ───

export const perplexityConfig: PlatformConfig = {
  name: "Perplexity",
  hostPatterns: ["www.perplexity.ai", "perplexity.ai"],
  inputSelector:
    'textarea[placeholder*="Ask"], textarea[placeholder*="search"], textarea',
  sendButtonSelector:
    'button[aria-label="Submit"], button[aria-label="Search"], button svg[data-icon="arrow-right"]',
  inputType: "textarea",
  platformId: "perplexity",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}

// ─── DeepSeek ───

export const deepseekConfig: PlatformConfig = {
  name: "DeepSeek",
  hostPatterns: ["chat.deepseek.com"],
  inputSelector:
    'textarea#chat-input, textarea[placeholder*="Send a message"], textarea',
  sendButtonSelector:
    'button[aria-label="Send"], div[role="button"][aria-label="Send"]',
  inputType: "textarea",
  platformId: "deepseek",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}

// ─── Mistral (Le Chat) ───

export const mistralConfig: PlatformConfig = {
  name: "Mistral",
  hostPatterns: ["chat.mistral.ai"],
  inputSelector: 'textarea[placeholder*="Ask"], textarea',
  sendButtonSelector: 'button[type="submit"], button[aria-label="Send"]',
  inputType: "textarea",
  platformId: "mistral",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}

// ─── HuggingChat ───

export const huggingchatConfig: PlatformConfig = {
  name: "HuggingChat",
  hostPatterns: ["huggingface.co"],
  inputSelector:
    'textarea[placeholder*="Ask"], textarea[enterkeyhint="send"], textarea',
  sendButtonSelector: 'button[type="submit"], button[aria-label="Send"]',
  inputType: "textarea",
  platformId: "huggingchat",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}

// ─── Poe ───

export const poeConfig: PlatformConfig = {
  name: "Poe",
  hostPatterns: ["poe.com"],
  inputSelector:
    'textarea[class*="TextArea"], textarea[placeholder*="Talk"], textarea',
  sendButtonSelector:
    'button[class*="SendButton"], button[aria-label="Send message"]',
  inputType: "textarea",
  platformId: "poe",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}

// ─── You.com ───

export const youConfig: PlatformConfig = {
  name: "You.com",
  hostPatterns: ["you.com"],
  inputSelector:
    'textarea[placeholder*="Ask"], textarea#search-input-textarea, textarea',
  sendButtonSelector: 'button[aria-label="Send"], button[type="submit"]',
  inputType: "textarea",
  platformId: "you",
  getText: (el) => (el as HTMLTextAreaElement).value,
  setText: (el, text) => setTextareaValue(el, text)
}
