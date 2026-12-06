import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Phones and small tablets show the sidebar as a slide-over drawer. */
export const SIDEBAR_DRAWER_QUERY = "(max-width: 960px)";

interface SidebarStore {
  /** Desktop: sidebar shown beside the page. Remembered between visits. */
  open: boolean;
  /** Phone: drawer open. Never remembered, so pages load without it. */
  drawerOpen: boolean;
  /** Show/hide: the drawer on small screens, the side column elsewhere. */
  toggle: () => void;
  closeDrawer: () => void;
  setOpen: (open: boolean) => void;
}

export const useSidebarStore = create<SidebarStore>()(
  persist(
    (set, get) => ({
      open: true,
      drawerOpen: false,
      toggle: () => {
        const drawer =
          typeof window !== "undefined" &&
          typeof window.matchMedia === "function" &&
          window.matchMedia(SIDEBAR_DRAWER_QUERY).matches;
        if (drawer) set({ drawerOpen: !get().drawerOpen });
        else set({ open: !get().open });
      },
      closeDrawer: () => set({ drawerOpen: false }),
      setOpen: (open) => set({ open }),
    }),
    {
      name: "bt_sidebar",
      partialize: (st) => ({ open: st.open }),
    }
  )
);
