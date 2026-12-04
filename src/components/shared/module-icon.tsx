import {
  BarChart3,
  Briefcase,
  ClipboardCheck,
  Compass,
  FileText,
  Map,
  Mic,
  Video,
  type LucideProps,
} from "lucide-react";
import type { PlatformModule } from "@/data/modules";

const ICON_MAP = {
  Mic,
  Video,
  FileText,
  ClipboardCheck,
  Map,
  Briefcase,
  BarChart3,
  Compass,
} as const;

interface ModuleIconProps extends LucideProps {
  name: PlatformModule["iconName"];
}

export function ModuleIcon({ name, ...props }: ModuleIconProps) {
  const IconComponent = ICON_MAP[name];
  return <IconComponent {...props} />;
}
