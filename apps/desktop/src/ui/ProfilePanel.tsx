import React, { useState, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileClient } from "../backend/profileClient";
import { syncPublicProfile } from "../backend/publicApi";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useToast } from "./ToastProvider";
import { cn } from "../lib/utils";
import { Camera } from "lucide-react";

export const ProfilePanel: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["userProfile"],
    queryFn: () => profileClient.get(),
  });

  const [displayName, setDisplayName] = useState("");
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  function handleImageFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
    setter: (value: string | null) => void
  ) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        setter(result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  useEffect(() => {
    if (data) {
      setDisplayName(data.display_name);
      setBirthDate(data.birth_date);
      setImageUrl(data.image_url);
      setBannerUrl(data.banner_url);
      setBio(data.bio);
      setCountry(data.country);
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      return profileClient.update({
        display_name: displayName || "Author",
        birth_date: birthDate && birthDate.length > 0 ? birthDate : null,
        image_url: imageUrl && imageUrl.length > 0 ? imageUrl : null,
        banner_url: bannerUrl && bannerUrl.length > 0 ? bannerUrl : null,
        bio: bio && bio.length > 0 ? bio : null,
        country: country && country.length > 0 ? country : null,
      });
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      queryClient.invalidateQueries({ queryKey: ["memories"] });
      toast.showToast({
        variant: "success",
        title: "Profile saved",
        description: "Your author profile has been updated.",
      });
      const displayNameForSync = displayName?.trim() || "Author";
      try {
        await syncPublicProfile({
          author_display_name: displayNameForSync,
          image_url: imageUrl ?? null,
          banner_url: bannerUrl ?? null,
          bio: bio ?? null,
          country: country ?? null,
        });
        queryClient.invalidateQueries({ queryKey: ["publicProfile"] });
      } catch {
        // Public API may be unavailable; local profile is already saved.
      }
    },
  });

  return (
    <Card className="mt-8">
      <CardHeader className="pb-4">
        <CardTitle>Author profile</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-muted-foreground">Loading profile…</p>}
        {isError && (
          <div className="p-4 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm">
            Could not load profile.
          </div>
        )}
        {!isLoading && !isError && (
          <>
            <div className="mb-8 border border-border rounded-lg overflow-hidden bg-card relative min-h-[200px] sm:min-h-[240px] group">
              <div
                className="absolute inset-0 bg-linear-to-r from-primary/20 via-accent/20 to-secondary/30"
                style={
                  bannerUrl
                    ? {
                        backgroundImage: `url(${bannerUrl})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  className="absolute inset-0 z-10 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  aria-label="Change banner image"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-white px-3 py-2 rounded-full bg-black/50">
                    <Camera className="h-4 w-4" />
                    <span>Change banner</span>
                  </div>
                </button>
              </div>
              <div className="relative flex items-end p-4 gap-4 min-h-[200px] sm:min-h-[240px] pointer-events-none z-10" style={{ isolation: "isolate" }}>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className={cn(
                    "relative h-20 w-20 shrink-0 rounded-full border-2 border-background overflow-hidden flex items-center justify-center shadow-md group/avatar pointer-events-auto",
                    imageUrl ? "bg-background" : "bg-primary"
                  )}
                  style={{ isolation: "isolate" }}
                  aria-label="Change profile image"
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-lg font-semibold text-white">
                      {(displayName).charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity">
                    <Camera className="h-5 w-5 text-white" />
                  </div>
                </button>
              </div>
            </div>

            <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmedName = (displayName || "").trim();
              if (!trimmedName) {
                setError("Display name is required.");
                return;
              }
              if (birthDate) {
                const parsed = Date.parse(birthDate);
                if (isNaN(parsed)) {
                  setError("Birth date is not valid.");
                  return;
                }
                const todayIso = new Date().toISOString().slice(0, 10);
                if (birthDate > todayIso) {
                  setError("Birth date cannot be in the future.");
                  return;
                }
              }
              setError(null);
              mutation.mutate();
            }}
            className="max-w-md space-y-6"
          >
            <div className="space-y-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (error) {
                    setError(null);
                  }
                }}
                className={cn(error?.includes("Display name") && "border border-destructive")}
                style={
                  error?.includes("Display name")
                    ? { border: "1px solid hsl(var(--destructive))" }
                    : undefined
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthDate">Birth date</Label>
              <Input
                id="birthDate"
                type="date"
                value={birthDate ?? ""}
                onChange={(e) => {
                  setBirthDate(e.target.value || null);
                  if (error) {
                    setError(null);
                  }
                }}
                className={cn(
                  "w-auto",
                  error?.includes("Birth date") && "border border-destructive"
                )}
                style={
                  error?.includes("Birth date")
                    ? { border: "1px solid hsl(var(--destructive))" }
                    : undefined
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Description</Label>
              <textarea
                id="bio"
                value={bio ?? ""}
                onChange={(e) => setBio(e.target.value || null)}
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Short description about yourself…"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                type="text"
                value={country ?? ""}
                onChange={(e) => setCountry(e.target.value || null)}
                placeholder="Country"
              />
            </div>

            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive rounded-md text-destructive text-xs">
                {error}
              </div>
            )}

            <Button type="submit" variant="outline" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save profile"}
            </Button>
          </form>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImageFileChange(e, setImageUrl)}
          />
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImageFileChange(e, setBannerUrl)}
          />
          </>
        )}
      </CardContent>
    </Card>
  );
};

