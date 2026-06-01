import { create } from "zustand";

export type ViewType = "knowledge" | "graph" | "timeline" | "insights" | "settings";

export interface KnowledgeItem {
  id: string;
  title: string;
  content_type: string;
  source_path?: string;
  created_at: string;
  size?: number;
  metadata?: Record<string, unknown>;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  count: number;
}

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
  knowledgeItems: KnowledgeItem[];
  setKnowledgeItems: (items: KnowledgeItem[]) => void;
  addKnowledgeItem: (item: KnowledgeItem) => void;

  // Tags
  tags: Tag[];
  setTags: (tags: Tag[]) => void;
  selectedTagFilter: string | null;
  setSelectedTagFilter: (tag: string | null) => void;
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

  // Tags
  tags: [],
  setTags: (tags) => set({ tags }),
  selectedTagFilter: null,
  setSelectedTagFilter: (tag) => set({ selectedTagFilter: tag }),
}));
