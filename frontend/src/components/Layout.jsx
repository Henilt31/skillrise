import { useEffect, useState, useCallback } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import CommandPalette from "./CommandPalette";
import { api } from "../api";
import { usePack } from "../context/PackContext";

export default function Layout() {
  const { activePack, loading: packLoading } = usePack();
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const refresh = useCallback(() => {
    api.getCategories().then(setCategories).catch(() => {});
    api.getStats().then(setStats).catch(() => {});
    api.getTopics({}).then(setAllTopics).catch(() => {});
  }, []);

  useEffect(() => {
    if (!packLoading) refresh();
  }, [refresh, packLoading, activePack?.slug]);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (packLoading) {
    return <div style={{ padding: 80, textAlign: "center", color: "var(--text-secondary)" }}>Loading…</div>;
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar categories={categories} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Header onOpenSearch={() => setPaletteOpen(true)} stats={stats} />
        <Outlet key={activePack?.slug} context={{ refreshShell: refresh }} />
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} allTopics={allTopics} />
    </div>
  );
}
