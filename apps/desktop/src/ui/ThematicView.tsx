import React from "react";
import { useQuery } from "@tanstack/react-query";
import { thematicClient } from "../backend/thematicClient";
import { memoryClient } from "../backend/memoryClient";
import type { Memory } from "../api/memory";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";

function extractEmotion(memory: Memory): string | null {
  const emotionMatch = memory.body_markdown.match(/_Emotion:\s*(.+?)_/i);
  return emotionMatch && emotionMatch[1] ? emotionMatch[1].trim() : null;
}

export const ThematicView: React.FC = () => {
  const [selectedEmotion, setSelectedEmotion] = React.useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["thematic"],
    queryFn: () => thematicClient.fetchSummary(),
  });

  const memoriesQuery = useQuery<Memory[]>({
    queryKey: ["memories"],
    queryFn: () => memoryClient.list(),
    enabled: !!selectedEmotion,
  });

  const maxCount = data && data.length > 0 ? Math.max(...data.map((n) => n.count)) : 1;

  const themedMemories =
    selectedEmotion && memoriesQuery.data
      ? memoriesQuery.data.filter((m) => {
          const emotion = extractEmotion(m) || "No emotion";
          return emotion === selectedEmotion;
        })
      : [];

  return (
    <div className="mt-8 flex flex-col lg:flex-row gap-6">
      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Thematic view</CardTitle>
          <CardDescription>
            Explore your memories by emotion clusters. Click an emotion to see a focused preview on
            the right.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && <p className="text-muted-foreground">Loading thematic summary…</p>}
          {!isLoading && (!data || data.length === 0) && (
            <p className="text-muted-foreground italic">No thematic data yet.</p>
          )}
          {!isLoading && data && data.length > 0 && (
            <ul className="list-none p-0 m-0 space-y-2">
              {data.map((node) => {
                const isActive = selectedEmotion === node.label;
                const barWidthPercent = (node.count / maxCount) * 100;

                return (
                  <li
                    key={node.label}
                    className={`mt-2 p-4 rounded-md cursor-pointer transition-all duration-200 ${
                      isActive
                        ? "bg-primary/10 border-2 border-primary"
                        : "bg-transparent border border-border hover:bg-accent hover:border-border"
                    }`}
                    onClick={() =>
                      setSelectedEmotion((current) =>
                        current === node.label ? null : node.label
                      )
                    }
                  >
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <div className="flex items-center gap-2">
                        <div
                          className={`text-base ${
                            isActive ? "font-semibold text-primary" : "font-medium text-foreground"
                          }`}
                        >
                          {node.label}
                        </div>
                        {isActive && (
                          <Badge variant="secondary" className="text-xs">
                            Active
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground font-medium">
                        {node.count} {node.count === 1 ? "memory" : "memories"}
                      </div>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${barWidthPercent}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="w-full lg:w-80 shrink-0">
        <CardHeader>
          <CardTitle className="text-base">Emotion details</CardTitle>
          <CardDescription>
            Small preview of memories linked to the selected emotion.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!selectedEmotion && (
            <p className="text-xs text-muted-foreground">
              Select an emotion on the left to see related memories here.
            </p>
          )}

          {selectedEmotion && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground truncate">
                  Emotion: <span className="font-semibold">{selectedEmotion}</span>
                </span>
                {memoriesQuery.isLoading && (
                  <span className="text-xs text-muted-foreground">Loading…</span>
                )}
                {!memoriesQuery.isLoading && (
                  <span className="text-xs text-muted-foreground">
                    {themedMemories.length === 0
                      ? "No memories yet"
                      : `Showing ${Math.min(3, themedMemories.length)} of ${
                          themedMemories.length
                        }`}
                  </span>
                )}
              </div>

              {!memoriesQuery.isLoading && themedMemories.length === 0 && (
                <p className="text-xs text-muted-foreground italic">
                  No memories captured for this emotion yet.
                </p>
              )}

              {!memoriesQuery.isLoading && themedMemories.length > 0 && (
                <ul className="list-none p-0 m-0 space-y-2">
                  {themedMemories.slice(0, 3).map((m) => {
                    const emotion = extractEmotion(m);
                    return (
                      <li
                        key={m.id}
                        className="rounded-md border border-border bg-card/60 px-3 py-2"
                      >
                        <div className="text-sm font-medium text-foreground line-clamp-1">
                          {m.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                          <span>{m.occurred_at}</span>
                          {emotion && (
                            <span className="italic truncate max-w-32 text-right">{emotion}</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
