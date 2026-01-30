import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAllPublicMemories } from "../backend/publicApi";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";

interface Props {
  onOpenProfile?: (authorName: string) => void;
}

export const PublicSearch: React.FC<Props> = ({ onOpenProfile }) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["publicSearchMemories"],
    queryFn: () => fetchAllPublicMemories(),
  });

  const [searchTerm, setSearchTerm] = useState<string>("");
  const [filter, setFilter] = useState<"all" | "memories" | "users">("all");

  const term = searchTerm.trim().toLowerCase();

  const memoryResults = useMemo(() => {
    if (!data || !term) {
      return [];
    }
    return data.filter((m) => {
      const inTitle = m.title.toLowerCase().includes(term);
      const inBody = m.body_markdown.toLowerCase().includes(term);
      return inTitle || inBody;
    });
  }, [data, term]);

  const userResults = useMemo(() => {
    if (!data || !term) {
      return [];
    }
    const set = new Set<string>();
    data.forEach((m) => {
      if (m.author_display_name.toLowerCase().includes(term)) {
        set.add(m.author_display_name);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data, term]);

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>Search public archive</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <p className="text-muted-foreground text-sm">Searching public memories…</p>
        )}
        {isError && (
          <div className="p-4 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm">
            Could not search public memories. Is the API running on port 4000?
          </div>
        )}
        {!isLoading && !isError && data && data.length === 0 && (
          <p className="text-muted-foreground italic">No public memories indexed yet.</p>
        )}
        {!isLoading && !isError && data && data.length > 0 && (
          <>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by author, title, or content…"
                className="max-w-md text-xs"
              />
              <div className="flex items-center gap-2">
                {searchTerm && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      setSearchTerm("");
                      setFilter("all");
                    }}
                  >
                    Clear
                  </Button>
                )}
                {searchTerm && (
                  <div className="inline-flex rounded-md border border-border bg-card p-0.5">
                    <button
                      type="button"
                      onClick={() => setFilter("all")}
                      className={`px-2 py-1 text-[11px] rounded-sm ${
                        filter === "all"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground"
                      }`}
                      aria-pressed={filter === "all"}
                      style={
                        filter === "all"
                          ? {
                              backgroundColor: "hsl(var(--primary))",
                              color: "hsl(var(--primary-foreground))",
                            }
                          : undefined
                      }
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("users")}
                      className={`px-2 py-1 text-[11px] rounded-sm ${
                        filter === "users"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground"
                      }`}
                      aria-pressed={filter === "users"}
                      style={
                        filter === "users"
                          ? {
                              backgroundColor: "hsl(var(--primary))",
                              color: "hsl(var(--primary-foreground))",
                            }
                          : undefined
                      }
                    >
                      Users
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("memories")}
                      className={`px-2 py-1 text-[11px] rounded-sm ${
                        filter === "memories"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground"
                      }`}
                      aria-pressed={filter === "memories"}
                      style={
                        filter === "memories"
                          ? {
                              backgroundColor: "hsl(var(--primary))",
                              color: "hsl(var(--primary-foreground))",
                            }
                          : undefined
                      }
                    >
                      Memories
                    </button>
                  </div>
                )}
              </div>
            </div>

            {!searchTerm && (
              <p className="text-sm text-muted-foreground italic">
                Start typing to search public users and memories.
              </p>
            )}

            {searchTerm && filter !== "memories" && userResults.length > 0 && (
              <div className="mb-4">
                <h3 className="text-xs font-semibold text-muted-foreground mb-2">
                  Users
                </h3>
                <ul className="list-none p-0 m-0 space-y-1.5">
                  {userResults.map((name) => (
                    <li key={name}>
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(name)}
                        className="w-full flex items-center justify-between rounded-md px-3 py-2 text-xs bg-card hover:bg-accent border border-border text-foreground"
                      >
                        <span className="truncate">{name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {searchTerm && filter !== "users" && memoryResults.length > 0 && (
              <div className="mt-4">
                <h3 className="text-xs font-semibold text-muted-foreground mb-2">
                  Memories
                </h3>
                <ul className="list-none p-0 m-0 space-y-3">
                  {memoryResults.map((m) => {
                    const snippet = m.body_markdown
                      .replace(/[#*_`>]/g, "")
                      .split("\n")
                      .join(" ")
                      .slice(0, 160);
                    return (
                      <li
                        key={m.id}
                        className="p-3 border border-border rounded-md bg-card text-xs shadow-sm"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="font-semibold truncate">{m.title}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {m.occurred_at}
                          </div>
                        </div>
                        <div className="text-[11px] text-muted-foreground mb-1">
                          By{" "}
                          <button
                            type="button"
                            onClick={() =>
                              onOpenProfile && onOpenProfile(m.author_display_name)
                            }
                            className="font-semibold underline-offset-2 hover:underline"
                          >
                            {m.author_display_name}
                          </button>
                        </div>
                        <div className="text-[11px] text-muted-foreground line-clamp-2">
                          {snippet}
                          {m.body_markdown.length > snippet.length ? "…" : ""}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {searchTerm &&
              userResults.length === 0 &&
              memoryResults.length === 0 && (
                <p className="text-sm text-muted-foreground italic">
                  No public users or memories match your search.
                </p>
              )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

