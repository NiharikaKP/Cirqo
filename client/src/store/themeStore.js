import { create } from "zustand";

const THEME_KEY = "cirqo_theme"; // index.html reads the same key

// Color of the phone browser's top bar in each mode (= --color-rail in index.css).
// index.html sets it on first load with the same two values.
const BAR_COLORS = { dark: "#060b1a", light: "#d3def5" };

// A small script in index.html has already chosen the mode before React starts,
// so the page never flashes in the wrong colors. Here we only read that choice.
export const useThemeStore = create((set, get) => ({
  theme: document.documentElement.dataset.theme,

  toggleTheme() {
    const theme = get().theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme; // index.css switches all the colors
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLORS[theme]);
    set({ theme });
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage is blocked or full: the mode still changes, it just isn't remembered.
    }
  },
}));
