import { create } from "zustand";

export type ViewType = "knowledge" | "graph" | "timeline" | "insights" | "settings";

interface AppState {
  // Current view
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;

  // Sidebar collapsed state
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // Chat panel visible state
  chatVisible: boolean;
  toggleChat: () => void;

  // Selected knowledge item
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;

  // Knowledge items
  knowledgeItems: any[];
  setKnowledgeItems: (items: any[]) => void;
  addKnowledgeItem: (item: any) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Current view
  currentView: "knowledge",
  setCurrentView: (view) => set({ currentView: view }),

  // Sidebar collapsed state
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  // Chat panel visible state
  chatVisible: true,
  toggleChat: () => set((state) => ({ chatVisible: !state.chatVisible })),

  // Selected knowledge item
  selectedItemId: null,
  setSelectedItemId: (id) => set({ selectedItemId: id }),

  // Knowledge items
  knowledgeItems: [],
  setKnowledgeItems: (items) => set({ knowledgeItems: items }),
  addKnowledgeItem: (item) =>
    set((state) => ({
      knowledgeItems: [item, ...state.knowledgeItems],
    })),
}));
