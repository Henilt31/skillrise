import { Search, Sun, Moon, CheckCircle2 } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import PackSwitcher from "./PackSwitcher";

export default function Header({ onOpenSearch, stats }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header
      style={{
        position: "sticky", top: 0, zIndex: 20,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 32px", background: "var(--glass)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border)", gap: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <PackSwitcher />
        <button
          onClick={onOpenSearch}
          className="focus-ring"
          style={{
            display: "flex", alignItems: "center", gap: 10, background: "var(--card)",
            border: "1px solid var(--border)", borderRadius: "var(--radius-md)",
            padding: "9px 14px", color: "var(--text-faint)", fontSize: 13.5, width: 260,
          }}
        >
          <Search size={15} />
          <span style={{ flex: 1, textAlign: "left" }}>Search…</span>
          <kbd style={{ fontSize: 11, border: "1px solid var(--border)", borderRadius: 4, padding: "1px 6px" }}>⌘K</kbd>
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        {stats && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-secondary)" }}>
            <CheckCircle2 size={15} color="var(--success)" />
            <span>{stats.mastered}/{stats.total} mastered</span>
          </div>
        )}
        <button
          onClick={toggleTheme}
          className="focus-ring"
          aria-label="Toggle theme"
          style={{
            width: 34, height: 34, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)",
            background: "var(--card)", color: "var(--text-secondary)", display: "flex",
            alignItems: "center", justifyContent: "center",
          }}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
