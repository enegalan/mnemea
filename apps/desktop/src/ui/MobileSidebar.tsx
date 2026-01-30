import React, { useState } from "react";
import { MainSidebar, type ViewType } from "./MainSidebar";
import { Button } from "../components/ui/button";
import { Menu, X } from "lucide-react";
import { cn } from "../lib/utils";

interface MobileSidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  onLock: () => void;
  isVaultUnlocked: boolean;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = (props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDesktopOpen, setIsDesktopOpen] = useState(true);

  const handleViewChange = (view: ViewType) => {
    props.onViewChange(view);
    setIsOpen(false);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      <div className="fixed top-4 left-4 z-50 flex flex-col gap-2">
        {/* Mobile toggle (only on small screens, when sidebar closed) */}
        {!isOpen && (
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsOpen(true)}
            className="shadow-lg lg:hidden"
            style={{ backgroundColor: "hsl(var(--background))" }}
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}
        {/* Desktop toggle (only on large screens, when desktop sidebar is closed) */}
        {!isDesktopOpen && (
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsDesktopOpen(true)}
            className="shadow-lg hidden lg:inline-flex"
            style={{ backgroundColor: "hsl(var(--background))" }}
            aria-label="Open sidebar"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}
      </div>
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={handleClose}
        />
      )}
      <div
        className={cn(
          "lg:hidden fixed left-0 top-0 h-full z-40 transition-transform duration-300 w-64",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <MainSidebar 
          {...props} 
          onViewChange={handleViewChange}
          onClose={handleClose}
          showCloseButton={true}
        />
      </div>
      {isDesktopOpen && (
        <div className="hidden lg:block fixed left-0 top-0 h-screen z-40">
          <MainSidebar
            {...props}
            onClose={() => setIsDesktopOpen(false)}
            showCloseButton={true}
          />
        </div>
      )}
    </>
  );
};
