import React from 'react';

/**
 * Technical spec block — [icon] · [label] · [mono value].
 * Used in product detail to show measures and characteristics.
 */
export function SpecBlock({ icon, label, value }) {
  return (
    <div style={{
      display: "flex", gap: 12, alignItems: "center",
      padding: 14, background: "var(--dk-bg, #F9F9F9)", borderRadius: "var(--dk-radius, 4px)",
    }}>
      <span style={{ flex: "none", color: "var(--dk-blue, #005496)", display: "inline-flex" }}>{icon}</span>
      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ fontSize: 11, color: "var(--dk-muted, #8899A6)", textTransform: "uppercase", letterSpacing: "0.05em", fontFamily: "var(--dk-font-sans)" }}>{label}</span>
        <span style={{ fontFamily: "var(--dk-font-mono)", fontSize: 18, color: "var(--dk-ink, #111)", fontWeight: 500 }}>{value}</span>
      </span>
    </div>
  );
}
