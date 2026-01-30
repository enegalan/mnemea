import React from "react";
import { useQuery } from "@tanstack/react-query";
import { marked } from "marked";
import { fetchFeaturedPublicMemories } from "../backend/publicApi";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";

interface Props {
  onOpenProfile?: (authorName: string) => void;
}

export const FeaturedPublicMemories: React.FC<Props> = ({ onOpenProfile }) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["featuredPublicMemories"],
    queryFn: () => fetchFeaturedPublicMemories(),
  });

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>Public memories</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-muted-foreground">Loading featured memories…</p>}
        {isError && (
          <div className="p-4 bg-destructive/10 border border-destructive rounded-md text-destructive text-sm">
            Could not load featured memories. Is the API running on port 4000?
          </div>
        )}
        {!isLoading && !isError && data && data.length === 0 && (
          <p className="text-muted-foreground italic">No public memories yet.</p>
        )}
        {!isLoading && !isError && data && data.length > 0 && (
          <ul className="list-none p-0 m-0 space-y-6">
            {data.map((m) => (
              <li
                key={m.id}
                className="mt-6 p-6 border border-border rounded-lg bg-card shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xl font-bold font-serif">{m.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {m.occurred_at}
                  </div>
                </div>
                <div className="text-sm text-muted-foreground mb-4 pb-4 border-b border-border">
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
                <div
                  className="mt-4 font-serif text-base leading-relaxed prose prose-slate max-w-none"
                  dangerouslySetInnerHTML={{ __html: marked(m.body_markdown) }}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

