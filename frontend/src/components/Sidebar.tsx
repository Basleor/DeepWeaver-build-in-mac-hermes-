import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "首页", icon: "🏠" },
  { to: "/workspace", label: "写作空间", icon: "✍️" },
  { to: "/anchors", label: "认知锚点", icon: "⚓" },
  { to: "/map", label: "认知地图", icon: "🗺️" },
  { to: "/frameworks", label: "表达框架", icon: "🧬" },
  { to: "/emotion", label: "感受挖掘", icon: "💡" },
  { to: "/style", label: "风格分析", icon: "📊" },
];

export function Sidebar() {
  return (
    <aside className="w-56 h-screen bg-gray-50 border-r border-gray-200 flex flex-col py-6 px-3 shrink-0">
      <div className="px-3 mb-8">
        <h1 className="text-lg font-bold text-primary-700">DeepWeaver</h1>
        <p className="text-xs text-gray-400">深构者</p>
      </div>
      <nav className="flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary-100 text-primary-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
