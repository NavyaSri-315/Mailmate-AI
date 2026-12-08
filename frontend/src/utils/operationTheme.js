/**
 * Centralized mode-specific styling tokens for Workspace operations.
 * All Tailwind classes are written as complete literals so Tailwind v4
 * detects and bundles every utility class.
 */

export const OPERATION_THEMES = {
  generate: {
    id: "generate",
    colors: {
      primary: "#5A3B9C",
      lightTint: "#E8DEFF",
      darkAccent: "#3B256B",
    },
    tabActive:
      "border-mode-generate/70 bg-surface text-mode-generate-dark shadow-xs ring-1 ring-mode-generate/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mode-generate/50",
    tabInactive:
      "border-transparent text-ink-muted hover:border-mode-generate/45 hover:bg-mode-generate-soft hover:text-mode-generate-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mode-generate/45",
    tabIconActive: "text-mode-generate",
    tabIconInactive: "text-ink-muted group-hover:text-mode-generate",
    tabIndicator: "bg-mode-generate",
    iconText: "text-mode-generate",
    iconContainer: "bg-mode-generate-soft text-mode-generate-dark",
    darkText: "text-mode-generate-dark",
    badge:
      "border border-mode-generate/35 bg-mode-generate-soft text-mode-generate-dark",
    inputFocus:
      "focus:border-mode-generate focus:outline-none focus:ring-2 focus:ring-mode-generate/30",
    focusRing: "focus:outline-none focus:ring-2 focus:ring-mode-generate/40",
    primaryButton:
      "bg-mode-generate text-white shadow-xs hover:bg-mode-generate-dark active:scale-[0.99] active:bg-mode-generate-dark focus:outline-none focus:ring-2 focus:ring-mode-generate/50",
    subtleButton:
      "border border-mode-generate/45 bg-mode-generate-soft text-mode-generate-dark hover:bg-mode-generate/20 focus:outline-none focus:ring-2 focus:ring-mode-generate/40",
    optionCardHover: "hover:border-mode-generate/65",
    optionSelectButton:
      "hover:border-mode-generate/45 hover:bg-mode-generate-soft hover:text-mode-generate-dark focus:outline-none focus:ring-2 focus:ring-mode-generate/40",
    spinner: "border-mode-generate-soft border-t-mode-generate",
    subtleSpinner: "border-mode-generate/40 border-t-mode-generate",
    bulletDot: "bg-mode-generate",
    sectionAccent: "border-l-2 border-l-mode-generate",
    historyTabActive: "bg-mode-generate text-white",
    historyTabInactive:
      "bg-surface-muted text-ink hover:bg-mode-generate-soft hover:text-mode-generate-dark",
    cardHover: "hover:border-mode-generate/55 hover:bg-surface-muted/60",
  },
  summarize: {
    id: "summarize",
    colors: {
      primary: "#3476B9",
      lightTint: "#E8F1FC",
      darkAccent: "#24568B",
    },
    tabActive:
      "border-mode-summarize/50 bg-surface text-mode-summarize-dark shadow-xs ring-1 ring-mode-summarize/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mode-summarize/40",
    tabInactive:
      "border-transparent text-ink-muted hover:border-mode-summarize/30 hover:bg-mode-summarize-soft/70 hover:text-mode-summarize-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mode-summarize/35",
    tabIconActive: "text-mode-summarize",
    tabIconInactive: "text-ink-muted group-hover:text-mode-summarize",
    tabIndicator: "bg-mode-summarize",
    iconText: "text-mode-summarize",
    iconContainer: "bg-mode-summarize-soft text-mode-summarize-dark",
    darkText: "text-mode-summarize-dark",
    badge:
      "border border-mode-summarize/20 bg-mode-summarize-soft text-mode-summarize-dark",
    inputFocus:
      "focus:border-mode-summarize focus:outline-none focus:ring-2 focus:ring-mode-summarize/20",
    focusRing: "focus:outline-none focus:ring-2 focus:ring-mode-summarize/30",
    primaryButton:
      "bg-mode-summarize text-white shadow-xs hover:bg-mode-summarize-dark active:scale-[0.99] active:bg-mode-summarize-dark focus:outline-none focus:ring-2 focus:ring-mode-summarize/40",
    subtleButton:
      "border border-mode-summarize/30 bg-mode-summarize-soft text-mode-summarize-dark hover:bg-mode-summarize/15 focus:outline-none focus:ring-2 focus:ring-mode-summarize/30",
    optionCardHover: "hover:border-mode-summarize/50",
    optionSelectButton:
      "hover:border-mode-summarize/30 hover:bg-mode-summarize-soft hover:text-mode-summarize-dark focus:outline-none focus:ring-2 focus:ring-mode-summarize/30",
    spinner: "border-mode-summarize-soft border-t-mode-summarize",
    subtleSpinner: "border-mode-summarize/30 border-t-mode-summarize",
    bulletDot: "bg-mode-summarize",
    sectionAccent: "border-l-2 border-l-mode-summarize",
    historyTabActive: "bg-mode-summarize text-white",
    historyTabInactive:
      "bg-surface-muted text-ink hover:bg-mode-summarize-soft hover:text-mode-summarize-dark",
    cardHover: "hover:border-mode-summarize/40 hover:bg-surface-muted/60",
  },
  improve: {
    id: "improve",
    colors: {
      primary: "#003B5C",
      lightTint: "#E6F0F5",
      darkAccent: "#002940",
    },
    tabActive:
      "border-mode-improve/60 bg-surface text-mode-improve shadow-xs ring-1 ring-mode-improve/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mode-improve/40",
    tabInactive:
      "border-transparent text-ink-muted hover:border-mode-improve/30 hover:bg-mode-improve-soft/70 hover:text-mode-improve focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mode-improve/35",
    tabIconActive: "text-mode-improve",
    tabIconInactive: "text-ink-muted group-hover:text-mode-improve",
    tabIndicator: "bg-mode-improve",
    iconText: "text-mode-improve",
    iconContainer: "bg-mode-improve-soft text-mode-improve",
    darkText: "text-mode-improve",
    badge:
      "border border-mode-improve/20 bg-mode-improve-soft text-mode-improve",
    inputFocus:
      "focus:border-mode-improve focus:outline-none focus:ring-2 focus:ring-mode-improve/20",
    focusRing: "focus:outline-none focus:ring-2 focus:ring-mode-improve/30",
    primaryButton:
      "bg-mode-improve text-white shadow-xs hover:bg-mode-improve-dark active:scale-[0.99] active:bg-mode-improve-dark focus:outline-none focus:ring-2 focus:ring-mode-improve/40",
    subtleButton:
      "border border-mode-improve/30 bg-mode-improve-soft text-mode-improve hover:bg-mode-improve/15 focus:outline-none focus:ring-2 focus:ring-mode-improve/30",
    optionCardHover: "hover:border-mode-improve/50",
    optionSelectButton:
      "hover:border-mode-improve/30 hover:bg-mode-improve-soft hover:text-mode-improve focus:outline-none focus:ring-2 focus:ring-mode-improve/30",
    spinner: "border-mode-improve-soft border-t-mode-improve",
    subtleSpinner: "border-mode-improve/30 border-t-mode-improve",
    bulletDot: "bg-mode-improve",
    sectionAccent: "border-l-2 border-l-mode-improve",
    historyTabActive: "bg-mode-improve text-white",
    historyTabInactive:
      "bg-surface-muted text-ink hover:bg-mode-improve-soft hover:text-mode-improve",
    cardHover: "hover:border-mode-improve/40 hover:bg-surface-muted/60",
  },
};

/**
 * Normalize an operation name (e.g. "generate_template" -> "generate")
 * and return its centralized theme tokens.
 *
 * @param {string} operation
 * @returns {typeof OPERATION_THEMES.generate}
 */
export function getOperationTheme(operation) {
  const key = (operation || "").toLowerCase();
  if (key === "summarize") return OPERATION_THEMES.summarize;
  if (key === "improve") return OPERATION_THEMES.improve;
  return OPERATION_THEMES.generate;
}
