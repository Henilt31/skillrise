import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Bookmark, PlayCircle, Settings, ChevronLeft, ChevronRight,
  Layers,
} from "lucide-react";
import { categoryColor } from "../utils/category";
import { usePack } from "../context/PackContext";

export default function Sidebar({ categories }) {
  const [collapsed, setCollapsed] = useState(false);
  const { activePack } = usePack();
  const navigate = useNavigate();

  const width = collapsed ? 76 : 264;

  return (
    <motion.aside
      animate={{ width }}
      transition={{ type: "spring", stiffness: 300, damping: 32 }}
      style={{
        minWidth: width,
        height: "100vh",
        position: "sticky",
        top: 0,
        background: "var(--surface)",
        borderRight: "1px solid var(--border)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div style={{ padding: "22px 20px 18px", display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 30, height: 30, borderRadius: 9, flexShrink: 0,
            background: "linear-gradient(135deg, var(--primary), var(--accent))",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <Layers size={16} color="#fff" strokeWidth={2.4} />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ fontWeight: 700, fontSize: 15, whiteSpace: "nowrap" }}
            >
              Skillrise
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <nav style={{ padding: "4px 12px", display: "flex", flexDirection: "column", gap: 2 }}>
        <SidebarLink to="/" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} end />
        <SidebarLink to="/continue-learning" icon={PlayCircle} label="Continue Learning" collapsed={collapsed} />
        <SidebarLink to="/bookmarks" icon={Bookmark} label="Bookmarks" collapsed={collapsed} />
        <SidebarLink to="/settings" icon={Settings} label="Settings" collapsed={collapsed} />
      </nav>

      {!collapsed && (
        <div style={{ padding: "20px 20px 8px", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", color: "var(--text-faint)", textTransform: "uppercase" }}>
          Categories
        </div>
      )}
      <nav style={{ padding: "0 12px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto", flex: 1 }}>
        {categories.map((c) => (
          <button
            key={c.name}
            onClick={() => navigate(`/category/${encodeURIComponent(c.name)}`)}
            title={collapsed ? c.name : undefined}
            style={{
              display: "flex", alignItems: "center", gap: 10, background: "none", border: "none",
              color: "var(--text-secondary)", padding: "9px 10px", borderRadius: "var(--radius-sm)",
              fontSize: 13.5, textAlign: "left", width: "100%",
            }}
            className="sidebar-cat-btn"
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: categoryColor(c.name), flexShrink: 0 }} />
            {!collapsed && (
              <>
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</span>
                <span style={{ fontSize: 11, color: "var(--text-faint)" }}>{c.mastered}/{c.total}</span>
              </>
            )}
          </button>
        ))}
      </nav>

      {!collapsed && activePack && (
        <div style={{ padding: "14px 20px", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {activePack.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--text-faint)" }}>
            <Layers size={13} />
            <span>{categories.reduce((s, c) => s + c.total, 0)} topics</span>
          </div>
        </div>
      )}

      <button
        onClick={() => setCollapsed((c) => !c)}
        style={{
          margin: 12, padding: "8px", background: "var(--card)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)", color: "var(--text-secondary)", display: "flex",
          alignItems: "center", justifyContent: "center",
        }}
      >
        {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
      </button>

      <style>{`
        .sidebar-cat-btn:hover { background: var(--hover); color: var(--text-primary); }
      `}</style>
    </motion.aside>
  );
}

function SidebarLink({ to, icon: Icon, label, collapsed, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={collapsed ? label : undefined}
      style={({ isActive }) => ({
        display: "flex", alignItems: "center", gap: 11, padding: "9px 10px", borderRadius: "var(--radius-sm)",
        fontSize: 13.5, fontWeight: 500,
        color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
        background: isActive ? "var(--hover)" : "transparent",
      })}
    >
      <Icon size={17} strokeWidth={2} style={{ flexShrink: 0 }} />
      {!collapsed && <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>}
    </NavLink>
  );
}
