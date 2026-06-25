import React from 'react';

/**
 * Dakota primary action button.
 * Variants: primary (Dakota Blue), secondary (outline), ghost (link-like).
 */
export function Button({ variant = 'primary', size = 'md', icon, children, disabled, ...rest }) {
  const base = {
    fontFamily: "var(--dk-font-sans)",
    fontWeight: 500,
    borderRadius: "var(--dk-radius, 4px)",
    border: "1px solid transparent",
    cursor: disabled ? "not-allowed" : "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    transition: "background 150ms cubic-bezier(0.2,0,0.2,1), color 150ms cubic-bezier(0.2,0,0.2,1)",
    fontSize: size === "lg" ? 14 : 13,
    padding: size === "lg" ? "11px 20px" : "9px 16px",
  };
  const variants = {
    primary: { background: "var(--dk-blue, #005496)", color: "#fff", borderColor: "var(--dk-blue, #005496)" },
    secondary: { background: "#fff", color: "var(--dk-ink, #111)", borderColor: "var(--dk-line, #E5E5E5)" },
    ghost: { background: "transparent", color: "var(--dk-blue, #005496)", padding: size === "lg" ? "11px 10px" : "9px 8px" },
  };
  const disabledStyle = disabled
    ? { background: "#fff", color: "var(--dk-disabled, #B7C0C7)", borderColor: "var(--dk-line, #E5E5E5)" }
    : {};
  return (
    <button style={{ ...base, ...variants[variant], ...disabledStyle }} disabled={disabled} {...rest}>
      {icon}
      {children}
    </button>
  );
}
