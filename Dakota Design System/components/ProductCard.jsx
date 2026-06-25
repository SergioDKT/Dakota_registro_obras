import React from 'react';

/**
 * Product catalog card: plinth image, category badge, title, mono reference, FT footer.
 */
export function ProductCard({ category = 'PAVING', categoryTone = 'ink', title, variant, reference, ft = 'FT10002', image, onClick }) {
  return (
    <div onClick={onClick} style={{
      width: 220, background: "#fff", border: "1px solid var(--dk-line, #E5E5E5)",
      borderRadius: "var(--dk-radius, 4px)",
      boxShadow: "0 1px 2px rgba(17,17,17,0.04), 0 2px 8px rgba(17,17,17,0.04)",
      overflow: "hidden", display: "flex", flexDirection: "column", cursor: onClick ? "pointer" : "default",
      fontFamily: "var(--dk-font-sans)",
    }}>
      <div style={{ background: "var(--dk-bg, #F9F9F9)", height: 160, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <span style={{
          position: "absolute", top: 12, left: 12,
          fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase",
          padding: "4px 8px", borderRadius: 3,
          background: categoryTone === 'blue' ? "var(--dk-blue, #005496)" : "var(--dk-ink, #111)", color: "#fff",
        }}>{category}</span>
        {image}
      </div>
      <div style={{ padding: "14px 14px 4px" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--dk-ink, #111)", letterSpacing: "-0.01em" }}>
          {title}{variant && <span style={{ fontWeight: 400, color: "var(--dk-muted, #8899A6)" }}> — {variant}</span>}
        </div>
        <div style={{ fontFamily: "var(--dk-font-mono)", fontSize: 11, color: "var(--dk-muted, #8899A6)", marginTop: 4 }}>{reference}</div>
      </div>
      <div style={{ padding: "8px 14px 14px", display: "flex", alignItems: "center", gap: 6, color: "var(--dk-blue, #005496)", fontSize: 12, fontFamily: "var(--dk-font-mono)" }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4"/></svg>
        {ft}
      </div>
    </div>
  );
}
