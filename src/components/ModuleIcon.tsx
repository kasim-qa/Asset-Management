import React from "react";
import {
  ArchiveX,
  ArrowLeftRight,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  MapPin,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  Tags,
  TrendingDown,
  UserCheck,
  Wrench,
} from "lucide-react";
import type { AssetModuleConfig } from "@/lib/asset-modules";

export function ModuleIcon({
  name,
  className = "w-5 h-5",
}: {
  name: AssetModuleConfig["iconName"];
  className?: string;
}) {
  switch (name) {
    case "Boxes":
      return <Boxes className={className} />;
    case "Tags":
      return <Tags className={className} />;
    case "MapPin":
      return <MapPin className={className} />;
    case "UserCheck":
      return <UserCheck className={className} />;
    case "ArrowLeftRight":
      return <ArrowLeftRight className={className} />;
    case "ShoppingBag":
      return <ShoppingBag className={className} />;
    case "TrendingDown":
      return <TrendingDown className={className} />;
    case "CalendarClock":
      return <CalendarClock className={className} />;
    case "Wrench":
      return <Wrench className={className} />;
    case "ClipboardList":
      return <ClipboardList className={className} />;
    case "ScanCheck":
      return <ScanLine className={className} />;
    case "ArchiveX":
      return <ArchiveX className={className} />;
    case "FileText":
      return <FileText className={className} />;
    case "ShieldCheck":
      return <ShieldCheck className={className} />;
    case "CheckCircle2":
      return <CheckCircle2 className={className} />;
    case "History":
      return <History className={className} />;
  }
}
