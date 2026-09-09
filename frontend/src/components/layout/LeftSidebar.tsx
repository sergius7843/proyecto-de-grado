import { Menu } from "lucide-react";
import type { AppMode, AppView, LevelId, ModuleId, SessionState } from "../../types/session";
import { getNavigation } from "../../app/navigation";

type LeftSidebarProps = {
  mode: AppMode;
  session: SessionState;
  collapsed: boolean;
  onToggle: () => void;
  onNavigate: (view: AppView, activeModule?: ModuleId | null) => void;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId, view?: AppView) => void;
};

export function LeftSidebar({ mode, session, collapsed, onToggle, onNavigate, onSelectLevel }: LeftSidebarProps) {
  const groups = getNavigation(mode);

  return (
    <aside className="left-sidebar border-r border-border-soft bg-white">
      <div className={`sidebar-toggle-row ${collapsed ? "justify-center" : "justify-between"}`}>
        {!collapsed ? <span className="text-xs font-semibold uppercase text-text-muted">Navegación</span> : null}
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-soft bg-white text-text-secondary transition hover:border-border-strong hover:bg-app-subtle hover:text-text-primary"
          title={collapsed ? "Expandir navegación" : "Contraer navegación"}
          aria-label={collapsed ? "Expandir navegación" : "Contraer navegación"}
          aria-expanded={!collapsed}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </div>

      <nav className="sidebar-navigation">
        {groups.map((group, groupIndex) => (
          <div key={group.label ?? groupIndex} className={`sidebar-group ${groupIndex ? "sidebar-group-divided" : ""}`}>
            {group.label && !collapsed ? (
              <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">
                {group.label}
              </p>
            ) : null}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  session.view === item.view &&
                  (item.module === undefined || item.module === session.activeModule) &&
                  (item.level === undefined || item.level === session.activeLevel);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => item.module && item.level
                      ? onSelectLevel(item.module, item.level, item.view)
                      : onNavigate(item.view, item.module)}
                    title={item.label}
                    aria-label={item.label}
                    className={`sidebar-link ${collapsed ? "sidebar-link-collapsed" : ""} ${
                      isActive
                        ? "bg-lab-primarySoft text-lab-primary"
                        : "text-text-secondary hover:bg-app-muted hover:text-text-primary"
                    }`}
                  >
                    <Icon size={19} className="shrink-0" aria-hidden="true" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
