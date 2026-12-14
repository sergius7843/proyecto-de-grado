import {
  BarChart3,
  BookOpen,
  CircuitBoard,
  ClipboardCheck,
  FlaskConical,
  GraduationCap,
  Home,
  Layers3,
  Map,
  MonitorPlay,
  Presentation,
  Radio,
  Route,
  SlidersHorizontal
} from "lucide-react";
import type { AppMode, AppView, LevelId, ModuleId } from "../types/session";

export type NavItem = {
  id: string;
  label: string;
  view: AppView;
  module?: ModuleId | null;
  level?: LevelId;
  icon: typeof Home;
};

export type NavGroup = {
  label?: string;
  items: NavItem[];
};

export const studentNavigation: NavGroup[] = [
  {
    items: [
      { id: "student-home", label: "Inicio", view: "home", icon: Home },
      { id: "learning-path", label: "Ruta de aprendizaje", view: "learning-path", icon: Route },
      { id: "pinout", label: "Pinout ESP32", view: "pinout", icon: Map }
    ]
  },
  {
    label: "Módulos",
    items: [
      { id: "module-signals", label: "Señales", view: "signals", module: "signals", icon: Radio },
      { id: "module-gpio", label: "GPIO", view: "module", module: "gpio", icon: CircuitBoard },
      { id: "module-adc", label: "ADC", view: "module", module: "adc", icon: SlidersHorizontal },
      { id: "module-pwm", label: "PWM", view: "module", module: "pwm", icon: Layers3 }
    ]
  },
  {
    label: "Trabajo guiado",
    items: [
      { id: "practices", label: "Prácticas guiadas", view: "practices", icon: FlaskConical }

      //{ id: "evaluations", label: "Mini evaluaciones", view: "evaluations", icon: ClipboardCheck },
      //{ id: "student-report", label: "Mi reporte", view: "student-report", icon: BarChart3 },
      //{ id: "evidence", label: "Evidencias", view: "evidence", icon: BookOpen }
    ]
  }
];

export const teacherNavigation: NavGroup[] = [
  {
    items: [
      { id: "teacher-home", label: "Inicio docente", view: "home", icon: GraduationCap },
      //{ id: "teacher-presentations", label: "Presentaciones", view: "presentations", icon: Presentation },
      { id: "teacher-pinout", label: "Pinout explicativo", view: "pinout", icon: Map },
      { id: "teacher-signals", label: "Comparar señales", view: "signals", module: null, icon: MonitorPlay }
    ]
  },
  {
    label: "Presentar módulo",
    items: [
      { id: "teacher-signals-s1", label: "Señales · S1", view: "signals", module: "signals", level: "S1", icon: Radio },
      //{ id: "teacher-signals-s2", label: "Señales · S2", view: "signals", module: "signals", level: "S2", icon: Radio },
      { id: "teacher-gpio", label: "GPIO", view: "module", module: "gpio", icon: CircuitBoard },
      { id: "teacher-adc", label: "ADC", view: "module", module: "adc", icon: SlidersHorizontal },
      { id: "teacher-pwm", label: "PWM", view: "module", module: "pwm", icon: Layers3 }
    ]
  },
  {
    label: "Clase",
    items: [
      { id: "teacher-practices", label: "Prácticas demostrativas", view: "practices", icon: FlaskConical }
    ]
  }
];

export function getNavigation(mode: AppMode) {
  return mode === "student" ? studentNavigation : teacherNavigation;
}
