import React from "react";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenuItem,
} from "../components/ui/sidebar";
import { Button } from "../components/ui/button";
import {
  BookOpen,
  Calendar,
  FileText,
  Heart,
  LayoutGrid,
  User,
  Lock,
  X,
} from "lucide-react";
import { cn } from "../lib/utils";

export type ViewType =
  | "capture"
  | "timeline"
  | "profile"
  | "public"
  | "public_profile"
  | "public_search";

interface MainSidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  onLock: () => void;
  isVaultUnlocked: boolean;
  onClose?: () => void;
  showCloseButton?: boolean;
}

export const MainSidebar: React.FC<MainSidebarProps> = ({
  currentView,
  onViewChange,
  onLock,
  isVaultUnlocked,
  onClose,
  showCloseButton = false,
}) => {
  const menuItems = [
    {
      id: "capture" as ViewType,
      label: "Capture Memory",
      icon: FileText,
    },
    {
      id: "timeline" as ViewType,
      label: "Timeline",
      icon: Calendar,
    },
    {
      id: "profile" as ViewType,
      label: "Profile",
      icon: User,
    },
    {
      id: "public" as ViewType,
      label: "Public Memories",
      icon: Heart,
    },
    {
      id: "public_search" as ViewType,
      label: "Search",
      icon: LayoutGrid,
    },
  ];

  return (
    <Sidebar className="h-full" style={{ backgroundColor: "hsl(var(--card))" }}>
      <SidebarHeader className="border-b" style={{ backgroundColor: "hsl(var(--card))" }}>
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 flex-1">
            <BookOpen className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-xl font-bold font-serif leading-tight">Mnemea</h1>
              <p className="text-xs text-muted-foreground">Memory Archive</p>
            </div>
          </div>
          {showCloseButton && onClose && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 shrink-0 rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:bg-accent hover:text-accent-foreground"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent style={{ backgroundColor: "hsl(var(--card))" }}>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <SidebarMenuItem
                key={item.id}
                active={currentView === item.id}
                onClick={() => onViewChange(item.id)}
                disabled={!isVaultUnlocked}
                className={cn(
                  !isVaultUnlocked && "opacity-50 cursor-not-allowed"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </SidebarMenuItem>
            );
          })}
        </SidebarGroup>
      </SidebarContent>
      {isVaultUnlocked && (
        <SidebarFooter className="border-t" style={{ backgroundColor: "hsl(var(--card))" }}>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={onLock}
          >
            <Lock className="h-4 w-4" />
            <span>Log out</span>
          </Button>
        </SidebarFooter>
      )}
    </Sidebar>
  );
};
