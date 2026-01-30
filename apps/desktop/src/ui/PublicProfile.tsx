import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { marked } from "marked";
import { fetchAllPublicMemories, fetchPublicProfile } from "../backend/publicApi";
import type { PublicMemory } from "../backend/publicApi";
import { Card, CardContent } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { cn } from "../lib/utils";

interface Props {
  authorName: string;
}

export const PublicProfile: React.FC<Props> = ({ authorName }) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["publicProfileMemories"],
    queryFn: () => fetchAllPublicMemories(),
  });

  const { data: profile } = useQuery({
    queryKey: ["publicProfile", authorName],
    queryFn: () => fetchPublicProfile(authorName),
    enabled: !!authorName,
  });

  const memories = useMemo(() => {
    if (!data) {
      return [];
    }
    return data.filter((m) => m.author_display_name === authorName);
  }, [data, authorName]);

  const [selectedMemory, setSelectedMemory] = useState<PublicMemory | null>(
    null
  );

  return (
    <div className="mt-8">
      <div className="rounded-lg overflow-hidden border border-border bg-card relative min-h-[200px] sm:min-h-[280px]">
        <div
          className="absolute inset-0 bg-linear-to-r from-primary/20 via-accent/20 to-secondary/30"
          style={
            profile?.banner_url
              ? {
                  backgroundImage: `url(${profile.banner_url})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        />
        <div className="relative flex items-end p-4 gap-4 min-h-[200px] sm:min-h-[280px]">
          <div
            className={cn(
              "relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full border-2 border-background overflow-hidden flex items-center justify-center shadow-lg",
              profile?.image_url ? "bg-background" : "bg-primary/20"
            )}
          >
            {profile?.image_url ? (
              <img
                src={profile.image_url}
                alt={authorName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-2xl sm:text-3xl font-semibold text-primary">
                {authorName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div
            className="flex-1 min-w-0 pb-1 px-3 py-2 rounded-lg"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.75)",
              color: "#fff",
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold font-serif truncate text-white">
                {authorName}
              </h1>
              {profile?.country && (
                <span className="text-xs px-2 py-0.5 rounded-full border border-white/50 text-white/90">
                  {profile.country}
                </span>
              )}
            </div>
            <p className="text-sm mt-0.5 text-white/90">
              {memories.length === 0 && !isLoading
                ? "No public memories yet"
                : `${memories.length} public ${memories.length === 1 ? "memory" : "memories"}`}
            </p>
            {profile?.bio && (
              <p className="text-sm mt-1 line-clamp-2 text-white/85">
                {profile.bio}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8">
        {isLoading && (
          <p className="text-muted-foreground text-sm">Loading public profile…</p>
        )}
        {isError && (
          <div className="p-4 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm">
            Could not load public profile. Is the API running on port 4000?
          </div>
        )}
        {!isLoading && !isError && memories.length === 0 && (
          <Card className="border-border">
            <CardContent className="py-12 text-center">
              <p className="text-sm text-muted-foreground italic">
                This author has no public memories yet.
              </p>
            </CardContent>
          </Card>
        )}
        {!isLoading && !isError && memories.length > 0 && (
          <>
            <h2 className="text-lg font-semibold text-foreground mb-6 font-serif">
              Memories
            </h2>
            <ul className="list-none p-0 m-0 relative border-l-2 border-border pl-10 ml-0.5">
              {memories.map((m) => (
                <li key={m.id} className="relative pb-10 last:pb-0">
                  <span
                    className="absolute left-0 w-3 h-3 rounded-full border-2 border-primary bg-card mt-4 -translate-x-[30px]"
                    style={{ backgroundColor: "hsl(var(--card))" }}
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedMemory(m)}
                    className="public-profile-memory-btn w-full text-left flex-1 min-w-0 space-y-1 rounded-md py-1 -ml-2 pl-2 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    <h3 className="text-base font-semibold font-serif text-foreground">
                      {m.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {m.occurred_at}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Dialog
        open={selectedMemory !== null}
        onOpenChange={(open) => !open && setSelectedMemory(null)}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedMemory && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif">
                  {selectedMemory.title}
                </DialogTitle>
              </DialogHeader>
              <p className="text-xs text-muted-foreground -mt-2">
                {selectedMemory.occurred_at}
              </p>
              <div
                className="font-serif text-sm leading-relaxed prose prose-slate max-w-none prose-p:my-2 prose-headings:my-3 mt-4"
                dangerouslySetInnerHTML={{
                  __html: marked(selectedMemory.body_markdown),
                }}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
