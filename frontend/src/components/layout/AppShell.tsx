import { useEffect, useState, type ReactNode } from "react";
import type { AppView, Esp32Pin, LevelId, ModuleId, SessionState } from "../../types/session";
import { BottomStepper } from "./BottomStepper";
import { LeftSidebar } from "./LeftSidebar";
import { TopBar } from "./TopBar";
import { TutorPanel } from "./TutorPanel";

type AppShellProps = {
  session: SessionState;
  selectedPin?: Esp32Pin;
  children: ReactNode;
  onNavigate: (view: AppView, activeModule?: ModuleId | null) => void;
  onSelectLevel: (moduleId: ModuleId, levelId: LevelId, view?: AppView) => void;
  onResetMode: () => void;
};

export function AppShell({ session, selectedPin, children, onNavigate, onSelectLevel, onResetMode }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return window.localStorage.getItem("esp32-sidebar-collapsed") === "true";
  });

  useEffect(() => {
    window.localStorage.setItem("esp32-sidebar-collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [session.view, session.activeModule, session.activeLevel]);

  if (!session.mode) return null;
  const showTutor = session.view !== "presentations";

  return (
    <div className="min-h-screen bg-app-bg text-text-primary">
      <TopBar session={session} selectedPinLabel={selectedPin?.label} onResetMode={onResetMode} />
      <div className={`app-shell-grid ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${showTutor ? "" : "without-tutor"}`}>
        <LeftSidebar
          mode={session.mode}
          session={session}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((current) => !current)}
          onNavigate={onNavigate}
          onSelectLevel={onSelectLevel}
        />
        <main className="workspace-main min-w-0 px-4 py-5 lg:px-5 2xl:px-7">{children}</main>
        {showTutor ? <TutorPanel session={session} selectedPin={selectedPin} /> : null}
      </div>
      {session.mode === "student" ? <BottomStepper currentView={session.view} /> : null}
    </div>
  );
}
