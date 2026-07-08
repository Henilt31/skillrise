import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../api";

const PackContext = createContext(null);

export function PackProvider({ children }) {
  const [packs, setPacks] = useState([]);
  const [activePack, setActivePack] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    return Promise.all([api.getPacks(), api.getActivePack()]).then(([p, active]) => {
      setPacks(p);
      setActivePack(active);
    });
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  async function switchPack(slug) {
    if (slug === activePack?.slug) return;
    await api.activatePack(slug);
    await refresh();
  }

  return (
    <PackContext.Provider value={{ packs, activePack, loading, switchPack }}>
      {children}
    </PackContext.Provider>
  );
}

export function usePack() {
  const ctx = useContext(PackContext);
  if (!ctx) throw new Error("usePack must be used within PackProvider");
  return ctx;
}
