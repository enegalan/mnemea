import React, { useMemo } from "react";
import type { Memory } from "../api/memory";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Checkbox } from "../components/ui/checkbox";
import { Separator } from "../components/ui/separator";
import { Button } from "../components/ui/button";

interface TimelineFiltersProps {
  memories: Memory[];
  yearFrom: string | null;
  yearTo: string | null;
  selectedEmotions: string[];
  onYearFromChange: (year: string | null) => void;
  onYearToChange: (year: string | null) => void;
  onEmotionToggle: (emotion: string) => void;
  onClearFilters: () => void;
}

function extractEmotions(memories: Memory[]): string[] {
  const emotionSet = new Set<string>();
  memories.forEach((memory) => {
    const emotionMatch = memory.body_markdown.match(/_Emotion:\s*(.+?)_/i);
    if (emotionMatch && emotionMatch[1]) {
      const emotion = emotionMatch[1].trim();
      if (emotion) {
        emotionSet.add(emotion);
      }
    }
  });
  return Array.from(emotionSet).sort();
}

function getAvailableYears(memories: Memory[]): string[] {
  const yearSet = new Set<string>();
  memories.forEach((memory) => {
    const year = memory.occurred_at.slice(0, 4);
    if (year) {
      yearSet.add(year);
    }
  });
  return Array.from(yearSet).sort();
}

export const TimelineFilters: React.FC<TimelineFiltersProps> = ({
  memories,
  yearFrom,
  yearTo,
  selectedEmotions,
  onYearFromChange,
  onYearToChange,
  onEmotionToggle,
  onClearFilters,
}) => {
  const availableYears = useMemo(() => getAvailableYears(memories), [memories]);
  const availableEmotions = useMemo(() => extractEmotions(memories), [memories]);

  const hasActiveFilters =
    yearFrom !== null ||
    yearTo !== null ||
    selectedEmotions.length > 0;

  return (
    <Card className="w-full lg:w-64 shrink-0 lg:sticky lg:top-0 lg:max-h-[calc(100vh-8rem)] overflow-y-auto">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Filters</CardTitle>
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClearFilters}
              className="h-7 px-2 text-xs"
            >
              Clear
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label className="text-sm font-semibold">Year Range</Label>
          <div className="space-y-2">
            <div className="space-y-1.5">
              <Label htmlFor="year-from" className="text-xs text-muted-foreground">
                From
              </Label>
              <Select
                value={yearFrom ?? "any"}
                onValueChange={(value) =>
                  onYearFromChange(value === "any" ? null : value)
                }
              >
                <SelectTrigger id="year-from" className="h-9">
                  <SelectValue placeholder="Any year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any year</SelectItem>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="year-to" className="text-xs text-muted-foreground">
                To
              </Label>
              <Select
                value={yearTo ?? "any"}
                onValueChange={(value) =>
                  onYearToChange(value === "any" ? null : value)
                }
              >
                <SelectTrigger id="year-to" className="h-9">
                  <SelectValue placeholder="Any year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any year</SelectItem>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <Label className="text-sm font-semibold">
            Emotions
            {selectedEmotions.length > 0 && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                ({selectedEmotions.length} selected)
              </span>
            )}
          </Label>
          {availableEmotions.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              No emotions found in memories yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {availableEmotions.map((emotion) => (
                <div key={emotion} className="flex items-center space-x-2">
                  <Checkbox
                    id={`emotion-${emotion}`}
                    checked={selectedEmotions.includes(emotion)}
                    onCheckedChange={() => onEmotionToggle(emotion)}
                  />
                  <Label
                    htmlFor={`emotion-${emotion}`}
                    className="text-sm font-normal cursor-pointer flex-1"
                  >
                    {emotion}
                  </Label>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
