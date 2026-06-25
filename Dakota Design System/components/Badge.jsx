import React from 'react';

/**
 * Category badge / tag chip used across the PIM catalog.
 * `badge` = solid category label (ALL CAPS). `chip` = bordered tag pill.
 */
export function Badge({ kind = 'badge', tone = 'ink', children }) {
  if (kind === 'chip') {
    const on = tone === 'active';
    return (
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        fontSize: 12, fontFamily: "var(--dk-font-mono)",
        color: on ? "var(--dk-blue, #005496)" : "var(--dk-ink, #111)",
        background: on ? "var(--dk-blue-soft, #E6EEF5)" : "#fff",
        border: `1px solid ${on ? "var(--dk-blue, #005496)" : "var(--dk-line, #E5E5E5)"}`,
        padding: "5px 10px", borderRadius: "var(--dk-radius, 4px)",
      }}>
        {children}
      </span>
    );
  }
  const tones = {
    ink: { background: "var(--dk-ink, #111)", color: "#fff" },
    blue: { background: "var(--dk-blue, #005496)", color: "#fff" },
    soft: { background: "var(--dk-bg, #F9F9F9)", color: "var(--dk-ink, #111)", border: "1px solid var(--dk-line, #E5E5E5)" },
  };
  return (
    <span style={{
      display: "inline-flex",
      fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase",
      padding: "4px 8px", borderRadius: "var(--dk-radius, 4px)",
      ...tones[tone === 'active' ? 'ink' : tone] || tones.ink,
    }}>
      {children}
    </span>
  );
}
