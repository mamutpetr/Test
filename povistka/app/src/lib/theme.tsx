import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { kv } from "./storage";

/** Повістка palette: graphite, warm white, amber. */
export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  bubbleMine: string;
  bubbleMineText: string;
  bubbleOther: string;
  danger: string;
  ok: string;
}

const light: Palette = {
  bg: "#F6F2EA",
  surface: "#FFFDF8",
  surfaceAlt: "#EEE8DC",
  border: "#E1D9CA",
  text: "#24221F",
  textMuted: "#6E675C",
  accent: "#B86E00",
  onAccent: "#FFFDF8",
  accentSoft: "#F6E3C2",
  bubbleMine: "#2B2D31",
  bubbleMineText: "#F6F2EA",
  bubbleOther: "#FFFDF8",
  danger: "#B3261E",
  ok: "#2E7D4F",
};

const dark: Palette = {
  bg: "#18191B",
  surface: "#222427",
  surfaceAlt: "#2C2F33",
  border: "#34373C",
  text: "#F1ECE2",
  textMuted: "#A39B8E",
  accent: "#F0A93B",
  onAccent: "#1B1A18",
  accentSoft: "#3A3122",
  bubbleMine: "#F0A93B",
  bubbleMineText: "#1B1A18",
  bubbleOther: "#2C2F33",
  danger: "#F2867E",
  ok: "#7CC79A",
};

export type ThemeMode = "system" | "light" | "dark";

interface ThemeCtx {
  c: Palette;
  dark: boolean;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
}

const Ctx = createContext<ThemeCtx>({ c: light, dark: false, mode: "system", setMode: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");
  useEffect(() => {
    void kv.get("theme").then((v) => {
      if (v === "light" || v === "dark" || v === "system") setModeState(v);
    });
  }, []);
  const value = useMemo<ThemeCtx>(() => {
    const isDark = mode === "dark" || (mode === "system" && system === "dark");
    return {
      c: isDark ? dark : light,
      dark: isDark,
      mode,
      setMode: (m) => {
        setModeState(m);
        void kv.set("theme", m);
      },
    };
  }, [mode, system]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
