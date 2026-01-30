import React, { useMemo } from "react";
import type { Memory } from "../api/memory";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { TimelineFilters } from "./TimelineFilters";

interface Group {
  year: string;
  items: Memory[];
}

interface Props {
  memories: Memory[];
  isLoading: boolean;
  activeLabel?: string | null;
  onSelectMemory?: (id: number) => void;
}

function groupByYear(memories: Memory[]): Group[] {
  const map: { [year: string]: Memory[] } = {};
  memories.forEach((m) => {
    const year = m.occurred_at.slice(0, 4);
    if (!map[year]) {
      map[year] = [];
    }
    map[year].push(m);
  });
  return Object.keys(map)
    .sort()
    .map((year) => ({ year, items: map[year] }));
}

function extractEmotion(memory: Memory): string | null {
  const emotionMatch = memory.body_markdown.match(/_Emotion:\s*(.+?)_/i);
  return emotionMatch && emotionMatch[1] ? emotionMatch[1].trim() : null;
}

export const TimelineView: React.FC<Props> = ({
  memories,
  isLoading,
  activeLabel,
  onSelectMemory,
}) => {
  const [yearFrom, setYearFrom] = React.useState<string | null>(null);
  const [yearTo, setYearTo] = React.useState<string | null>(null);
  const [selectedEmotions, setSelectedEmotions] = React.useState<string[]>([]);

  const filtered = useMemo(() => {
    let result = memories;

    if (activeLabel) {
      const isYear = /^\d{4}$/.test(activeLabel);
      result = result.filter((m) => {
        if (isYear) {
          return m.occurred_at.slice(0, 4) === activeLabel;
        }
        const emotion = extractEmotion(m);
        return emotion === activeLabel;
      });
    }

    if (yearFrom) {
      result = result.filter((m) => m.occurred_at.slice(0, 4) >= yearFrom);
    }

    if (yearTo) {
      result = result.filter((m) => m.occurred_at.slice(0, 4) <= yearTo);
    }

    if (selectedEmotions.length > 0) {
      result = result.filter((m) => {
        const emotion = extractEmotion(m);
        return emotion && selectedEmotions.includes(emotion);
      });
    }

    return result;
  }, [memories, activeLabel, yearFrom, yearTo, selectedEmotions]);

  const handleEmotionToggle = (emotion: string) => {
    setSelectedEmotions((prev) =>
      prev.includes(emotion)
        ? prev.filter((e) => e !== emotion)
        : [...prev, emotion]
    );
  };

  const handleClearFilters = () => {
    setYearFrom(null);
    setYearTo(null);
    setSelectedEmotions([]);
  };

  if (isLoading) {
    return (
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading memories…</p>
        </CardContent>
      </Card>
    );
  }

  const groups = groupByYear(filtered);
  const hasActiveFilters =
    yearFrom !== null || yearTo !== null || selectedEmotions.length > 0;

  return (
    <div className="mt-8 flex flex-col lg:flex-row lg:items-start gap-6">
      <TimelineFilters
        memories={memories}
        yearFrom={yearFrom}
        yearTo={yearTo}
        selectedEmotions={selectedEmotions}
        onYearFromChange={setYearFrom}
        onYearToChange={setYearTo}
        onEmotionToggle={handleEmotionToggle}
        onClearFilters={handleClearFilters}
      />
      <Card className="flex-1 min-w-0">
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle>Timeline</CardTitle>
            {activeLabel && (
              <Badge variant="secondary">
                {/^\d{4}$/.test(activeLabel) ? "Year" : "Emotion"}:
                <strong className="ml-1">{activeLabel}</strong>
              </Badge>
            )}
            <div className="flex items-center gap-2 ml-auto">
              {hasActiveFilters && (
                <>
                  <Badge variant="outline">
                    {filtered.length} {filtered.length === 1 ? "memory" : "memories"} shown
                  </Badge>
                  {filtered.length !== memories.length && (
                    <Badge variant="secondary" className="text-xs">
                      of {memories.length} total
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {groups.length === 0 && (
            <p className="text-muted-foreground italic">
              {hasActiveFilters || activeLabel
                ? "No memories match the current filters."
                : "No memories captured yet."}
            </p>
          )}
          {groups.map((group) => (
            <div key={group.year} className="mt-8">
              <h3 className="text-xl font-semibold mb-4 text-foreground font-serif">
                {group.year}
              </h3>
              <ul className="list-none p-0 m-0">
                {group.items.map((m) => {
                  const emotion = extractEmotion(m);
                  return (
                    <li
                      key={m.id}
                      className="mt-4 pl-6 border-l-4 border-primary cursor-pointer transition-all duration-200 pt-2 pb-2 hover:bg-accent/50 hover:pl-8"
                      onClick={() => {
                        if (onSelectMemory) {
                          onSelectMemory(m.id);
                        }
                      }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="text-base font-medium text-foreground mb-1">
                            {m.title}
                            {m.author_age_years != null && (
                              <span className="ml-2 text-sm font-normal text-muted-foreground">
                                (age {m.author_age_years})
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">{m.occurred_at}</div>
                        </div>
                        {emotion && (
                          <Badge variant="outline" className="shrink-0">
                            {emotion}
                          </Badge>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

