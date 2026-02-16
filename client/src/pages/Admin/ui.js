export const UI = {
  RED: "#e11d2e",

  card: {
    background: "rgba(255,255,255,0.92)",
    border: "1px solid rgba(17,24,39,0.08)",
    borderRadius: 22,
    padding: 18,
    boxShadow: "0 18px 55px rgba(17,24,39,0.08)",
    backdropFilter: "blur(10px)"
  },

  h3: { margin: 0, marginBottom: 10, fontWeight: 950, fontSize: 16 },
  sub: { fontSize: 12, opacity: 0.7, marginTop: 4 },

  row: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" },

  input: {
    padding: "12px 14px",
    borderRadius: 14,
    border: "1px solid rgba(17,24,39,0.10)",
    outline: "none",
    background: "rgba(255,255,255,0.95)",
    minWidth: 220
  },

  btnPrimary: {
    padding: "12px 14px",
    borderRadius: 14,
    border: "1px solid rgba(225,29,46,0.25)",
    background: "rgba(255,241,242,0.95)",
    color: "#e11d2e",
    cursor: "pointer",
    fontWeight: 950
  },

  btnGhost: {
    padding: "10px 12px",
    borderRadius: 999,
    border: "1px solid rgba(17,24,39,0.12)",
    background: "rgba(255,255,255,0.92)",
    cursor: "pointer",
    fontWeight: 900
  },

  btnDanger: {
    padding: "10px 12px",
    borderRadius: 999,
    border: "1px solid rgba(239,68,68,0.25)",
    background: "rgba(255,255,255,0.92)",
    color: "#dc2626",
    cursor: "pointer",
    fontWeight: 900
  },

  table: {
    border: "1px solid rgba(17,24,39,0.08)",
    borderRadius: 16,
    overflow: "hidden",
    background: "rgba(255,255,255,0.80)"
  },

  thead: {
    display: "grid",
    gap: 10,
    padding: "12px 14px",
    background: "rgba(17,24,39,0.03)",
    fontWeight: 950,
    fontSize: 12,
    opacity: 0.85
  },

  trow: {
    display: "grid",
    gap: 10,
    padding: "12px 14px",
    borderTop: "1px solid rgba(17,24,39,0.06)",
    alignItems: "center"
  },

  empty: { padding: 14, fontSize: 13, opacity: 0.7 }
};
