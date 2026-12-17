import {
  Briefcase,
  Cloud,
  Globe,
  Mail,
  Newspaper,
  Phone,
  Sparkle,
  type LucideIcon,
} from "lucide-react";
import type { SourceKind } from "./agent-flow.types";

export const SOURCE_ICONS: Record<SourceKind, LucideIcon> = {
  crm: Cloud,
  email: Mail,
  call: Phone,
  news: Newspaper,
  web: Globe,
  jobs: Briefcase,
  rox: Sparkle,
};
