// Platform Configuration Type Definitions

export interface PlatformConfig {
  /** Display name (e.g. "ChatGPT") */
  name: string

  /** URL hostname patterns to match */
  hostPatterns: string[]

  /** CSS selector for the prompt input element */
  inputSelector: string

  /** CSS selector for the send/submit button */
  sendButtonSelector: string

  /** Type of input element */
  inputType: "textarea" | "contenteditable"

  /** Platform identifier sent to the API */
  platformId: string

  /** Extract text from the input element */
  getText: (el: Element) => string

  /** Set text on the input element */
  setText: (el: Element, text: string) => void

  /** Optional: Trigger an input event for React state sync */
  triggerInputEvent?: (el: Element) => void
}
