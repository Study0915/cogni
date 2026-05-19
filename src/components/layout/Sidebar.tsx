import { ViewType, useAppStore } from "../../stores/appStore";

interface NavItem {
  id: ViewType;
  label: string;
  icon: string;
}

const navItems: NavItem[] = [
  { id: "knowledge", label: "Knowledge Base", icon: "📚" },
  { id: "graph", label: "Knowledge Graph", icon: "🕸️" },
  { id: "timeline", label: "Timeline", icon: "⏱️" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

export function Sidebar() {
  const { currentView, setCurrentView, sidebarCollapsed, toggleSidebar } =
    useAppStore();

  return (
    <aside
      className={`
        flex flex-col bg-gray-800 border-r border-gray-700 transition-all duration-300
        ${sidebarCollapsed ? "w-16" : "w-64"}
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        {!sidebarCollapsed && (
          <h1 className="text-xl font-bold text-primary-400">Cogni</h1>
        )}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg hover:bg-gray-700 transition-colors"
        >
          {sidebarCollapsed ? "→" : "←"}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`
              w-full flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors
              ${
                currentView === item.id
                  ? "bg-primary-600 text-white"
                  : "text-gray-400 hover:bg-gray-700 hover:text-white"
              }
            `}
          >
            <span className="text-xl">{item.icon}</span>
            {!sidebarCollapsed && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        {!sidebarCollapsed && (
          <div className="text-xs text-gray-500">Cogni v0.1.0</div>
        )}
      </div>
    </aside>
  );
}
