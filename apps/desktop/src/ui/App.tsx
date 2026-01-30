import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { vaultClient } from "../backend/vaultClient";
import { profileClient } from "../backend/profileClient";
import { memoryClient } from "../backend/memoryClient";
import type { Memory } from "../api/memory";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent } from "../components/ui/card";
import { MemoryEditor } from "./MemoryEditor";
import { TimelineView } from "./TimelineView";
import { FeaturedPublicMemories } from "./FeaturedPublicMemories";
import { ProfilePanel } from "./ProfilePanel";
import { MemoryDetail } from "./MemoryDetail";
import { PublicProfile } from "./PublicProfile";
import { PublicSearch } from "./PublicSearch";
import { MobileSidebar, type ViewType } from "./MobileSidebar";
import { ToastProvider, useToast } from "./ToastProvider";
import { cn } from "../lib/utils";

const AppInner: React.FC = () => {
  const toast = useToast();
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selectedMemoryId, setSelectedMemoryId] = useState<number | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>("capture");
  const [memoryToEdit, setMemoryToEdit] = useState<Memory | null>(null);
  const [publicProfileAuthor, setPublicProfileAuthor] = useState<string | null>(
    null
  );

  const memoriesQuery = useQuery<Memory[]>({
    queryKey: ["memories"],
    queryFn: () => memoryClient.list(),
    enabled: isVaultUnlocked === true,
  });

  useEffect(() => {
    vaultClient.getStatus().then(setIsVaultUnlocked).catch(() => setIsVaultUnlocked(false));
    vaultClient.isInitialized().then(setIsInitialized).catch(() => setIsInitialized(false));
  }, []);

  async function handleLogin() {
    try {
      const trimmedPassword = password.trim();
      if (!trimmedPassword) {
        setError("Password is required.");
        return;
      }
      if (isInitialized === false && !username.trim()) {
        setError("Username is required to create an account.");
        return;
      }
      setError(null);
      await vaultClient.initOrUnlock(trimmedPassword);
      setIsVaultUnlocked(true);
      if (isInitialized === false) {
        const displayName = username.trim() || "Author";
        await profileClient.update({
          display_name: displayName,
          birth_date: null,
          image_url: null,
          banner_url: null,
          bio: null,
          country: null,
        });
      }
      toast.showToast({
        variant: "success",
        title: isInitialized ? "Logged in" : "Account created",
        description: isInitialized
          ? "Welcome back."
          : "Your memory vault is ready.",
      });
    } catch (e) {
      setError(isInitialized ? "Invalid password." : "Could not create account.");
      setIsVaultUnlocked(false);
    }
  }

  async function handleLock() {
    await vaultClient.lock();
    setIsVaultUnlocked(false);
    toast.showToast({
      variant: "default",
      title: "Logged out",
      description: "You can log in again with your username and password.",
    });
  }

  function renderCurrentView() {
    if (!isVaultUnlocked) {
      return null;
    }

    switch (currentView) {
      case "capture":
        return (
          <MemoryEditor
            memoryToEdit={memoryToEdit}
            onCancel={() => {
              setMemoryToEdit(null);
            }}
          />
        );
      case "timeline":
        return (
          <TimelineView
            memories={memoriesQuery.data || []}
            isLoading={memoriesQuery.isLoading}
            onSelectMemory={(id) => setSelectedMemoryId(id)}
          />
        );
      case "profile":
        return <ProfilePanel />;
      case "public":
        return (
          <FeaturedPublicMemories
            onOpenProfile={(author) => {
              setPublicProfileAuthor(author);
              setCurrentView("public_profile");
            }}
          />
        );
      case "public_profile":
        return publicProfileAuthor ? (
          <PublicProfile authorName={publicProfileAuthor} />
        ) : (
          <FeaturedPublicMemories
            onOpenProfile={(author) => {
              setPublicProfileAuthor(author);
              setCurrentView("public_profile");
            }}
          />
        );
      case "public_search":
        return (
          <PublicSearch
            onOpenProfile={(author) => {
              setPublicProfileAuthor(author);
              setCurrentView("public_profile");
            }}
          />
        );
      default:
        return <MemoryEditor />;
    }
  }

  return (
    <div className="min-h-screen bg-background font-sans text-foreground leading-relaxed flex">
      {isVaultUnlocked && (
        <MobileSidebar
          currentView={currentView}
          onViewChange={setCurrentView}
          onLock={handleLock}
          isVaultUnlocked={isVaultUnlocked === true}
        />
      )}
      <div className={`flex-1 ${isVaultUnlocked ? "lg:ml-64" : ""} transition-all duration-300`}>
        <div className="max-w-6xl mx-auto px-8 py-12">
          {!isVaultUnlocked && (
            <>
              <header className="mb-12 pb-8 border-b-2 border-border">
                <h1 className="text-4xl font-bold m-0 text-foreground font-serif">
                  Mnemea
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                  A personal memory archive.
                </p>
              </header>

              <Card className="mb-8 max-w-md">
                <CardContent className="pt-6">
                  <h2 className="text-lg font-semibold text-foreground font-serif mb-4">
                    {isInitialized === null
                      ? "Loading…"
                      : isInitialized
                      ? "Log in"
                      : "Create account"}
                  </h2>

                  <div className="space-y-2 mb-4">
                    <Label htmlFor="username">
                      {isInitialized ? "Username or email" : "Username"}
                    </Label>
                    <Input
                      id="username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={isInitialized ? "Username or email" : "Your display name"}
                      className={cn(
                        "min-w-64",
                        error?.includes("Username") && "border border-destructive"
                      )}
                      style={
                        error?.includes("Username")
                          ? { border: "1px solid hsl(var(--destructive))" }
                          : undefined
                      }
                    />
                  </div>

                  <div className="space-y-2 mb-4">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={isInitialized ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="••••••••"
                      className={cn(
                        "min-w-64",
                        error && "border border-destructive"
                      )}
                      style={
                        error
                          ? { border: "1px solid hsl(var(--destructive))" }
                          : undefined
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleLogin();
                      }}
                    />
                  </div>

                  <div className="mt-6 flex gap-3">
                    <Button
                      variant="outline"
                      onClick={handleLogin}
                      disabled={isInitialized === null}
                    >
                      {isInitialized === null
                        ? "Loading…"
                        : isInitialized
                        ? "Log in"
                        : "Create account"}
                    </Button>
                  </div>

                  {error && (
                    <div className="mt-4 p-4 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm">
                      {error}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {isVaultUnlocked && (
            <>
              <header className="mb-8 pb-6 border-b border-border">
                <h2 className="text-2xl font-semibold text-foreground font-serif">
                  {currentView === "capture" && "Capture a Memory"}
                  {currentView === "timeline" && "Timeline"}
                  {currentView === "profile" && "Author Profile"}
                  {currentView === "public" && "Featured Public Memories"}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {currentView === "capture" &&
                    "Record a new memory with narrative, meaning, and emotion."}
                  {currentView === "timeline" && "Browse your memories chronologically."}
                  {currentView === "profile" &&
                    "Manage your author profile and personal information."}
                  {currentView === "public" &&
                    "Discover featured memories shared by others."}
                </p>
              </header>
              {renderCurrentView()}
              {selectedMemoryId != null && memoriesQuery.data && memoriesQuery.data.length > 0 && (
                <MemoryDetail
                  memories={memoriesQuery.data}
                  selectedId={selectedMemoryId}
                  onClose={() => setSelectedMemoryId(null)}
                  onSelectId={(id) => setSelectedMemoryId(id)}
                  onEdit={(memory) => {
                    setMemoryToEdit(memory);
                    setCurrentView("capture");
                    setSelectedMemoryId(null);
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
};

