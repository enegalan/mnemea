import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memoryClient } from "../backend/memoryClient";
import { publishPublicMemory } from "../backend/publicApi";
import type { Memory } from "../api/memory";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Checkbox } from "../components/ui/checkbox";
import { DatePicker } from "../components/ui/date-picker";
import { Save } from "lucide-react";
import { useToast } from "./ToastProvider";
import { cn } from "../lib/utils";
import { parseISO, format } from "date-fns";

interface Props {
  memoryToEdit?: Memory | null;
  onCancel?: () => void;
}

function parseMemoryBody(bodyMarkdown: string): { narrative: string; meaning: string; emotion: string } {
  const lines = bodyMarkdown.split("\n");
  let narrative = "";
  let meaning = "";
  let emotion = "";

  let currentSection = "narrative";
  const meaningLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (line.trim() === "## Why this matters") {
      currentSection = "meaning";
      continue;
    }
    
    if (line.match(/^_Emotion:\s*(.+?)_$/i)) {
      emotion = line.match(/^_Emotion:\s*(.+?)_$/i)?.[1]?.trim() || "";
      continue;
    }
    
    if (currentSection === "narrative") {
      if (narrative) narrative += "\n";
      narrative += line;
    } else if (currentSection === "meaning") {
      meaningLines.push(line);
    }
  }

  meaning = meaningLines.join("\n").trim();

  return { narrative: narrative.trim(), meaning, emotion };
}

export const MemoryEditor: React.FC<Props> = ({ memoryToEdit, onCancel }) => {
  const [title, setTitle] = useState("");
  const [occurredAtDate, setOccurredAtDate] = useState<Date | undefined>(undefined);
  const [narrative, setNarrative] = useState("");
  const [meaning, setMeaning] = useState("");
  const [emotion, setEmotion] = useState("");
  const [publishPublicly, setPublishPublicly] = useState(false);
  const [errors, setErrors] = useState<{
    title?: string;
    occurredAtDate?: string;
    narrative?: string;
  }>({});
  const toast = useToast();

  useEffect(() => {
    if (memoryToEdit) {
      setTitle(memoryToEdit.title);
      setOccurredAtDate(memoryToEdit.occurred_at ? parseISO(memoryToEdit.occurred_at) : undefined);
      const parsed = parseMemoryBody(memoryToEdit.body_markdown || "");
      setNarrative(parsed.narrative);
      setMeaning(parsed.meaning);
      setEmotion(parsed.emotion);
    } else {
      setTitle("");
      setOccurredAtDate(undefined);
      setNarrative("");
      setMeaning("");
      setEmotion("");
      setPublishPublicly(false);
    }
  }, [memoryToEdit]);

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      if (!occurredAtDate) {
        throw new Error("Date is required");
      }

      const lines = [];
      lines.push(narrative);
      if (meaning.trim().length > 0) {
        lines.push("");
        lines.push("## Why this matters");
        lines.push(meaning);
      }
      if (emotion.trim().length > 0) {
        lines.push("");
        lines.push(`_Emotion: ${emotion}_`);
      }
      const bodyMarkdown = lines.join("\n");
      const occurredAt = format(occurredAtDate, "yyyy-MM-dd");

      let memory: Memory;
      if (memoryToEdit) {
        memory = await memoryClient.update({
          id: memoryToEdit.id,
          title,
          body_markdown: bodyMarkdown,
          occurred_at: occurredAt,
        });
      } else {
        memory = await memoryClient.create({
          title,
          body_markdown: bodyMarkdown,
          occurred_at: occurredAt,
        });
      }

      if (publishPublicly) {
        await publishPublicMemory({
          title,
          body_markdown: bodyMarkdown,
          occurred_at: occurredAt,
          is_featured: true,
        });
      }

      return memory;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["memories"] });
      queryClient.invalidateQueries({ queryKey: ["featuredPublicMemories"] });
      toast.showToast({
        variant: "success",
        title: memoryToEdit ? "Memory updated" : "Memory saved",
        description: memoryToEdit
          ? "Your changes have been stored in the vault."
          : "Your new memory has been stored in the vault.",
      });
      if (!memoryToEdit) {
        setTitle("");
        setOccurredAtDate(undefined);
        setNarrative("");
        setMeaning("");
        setEmotion("");
        setPublishPublicly(false);
      }
      if (onCancel) {
        onCancel();
      }
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: { title?: string; occurredAtDate?: string; narrative?: string } = {};
    if (!title.trim()) {
      nextErrors.title = "Title is required.";
    }
    if (!occurredAtDate) {
      nextErrors.occurredAtDate = "Date is required.";
    }
    if (!narrative.trim()) {
      nextErrors.narrative = "Narrative is required.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    mutation.mutate();
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>{memoryToEdit ? "Edit memory" : "Capture a memory"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) {
                  setErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              onBlur={() => {
                if (!title.trim()) {
                  setErrors((prev) => ({ ...prev, title: "Title is required." }));
                }
              }}
              className={cn(errors.title && "border border-destructive")}
              style={
                errors.title
                  ? { border: "1px solid hsl(var(--destructive))" }
                  : undefined
              }
            />
            {errors.title && (
              <p className="text-xs text-destructive mt-1">{errors.title}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>When did it happen?</Label>
            <DatePicker
              date={occurredAtDate}
              onDateChange={(date) => {
                setOccurredAtDate(date);
                if (errors.occurredAtDate) {
                  setErrors((prev) => ({ ...prev, occurredAtDate: undefined }));
                }
              }}
              placeholder="Pick a date"
              className={cn(errors.occurredAtDate && "border border-destructive")}
            />
            {errors.occurredAtDate && (
              <p className="text-xs text-destructive mt-1">{errors.occurredAtDate}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="narrative">What happened?</Label>
            <Textarea
              id="narrative"
              value={narrative}
              onChange={(e) => {
                setNarrative(e.target.value);
                if (errors.narrative) {
                  setErrors((prev) => ({ ...prev, narrative: undefined }));
                }
              }}
              onBlur={() => {
                if (!narrative.trim()) {
                  setErrors((prev) => ({ ...prev, narrative: "Narrative is required." }));
                }
              }}
              rows={5}
              className={cn(
                "font-serif resize-y",
                errors.narrative && "border border-destructive"
              )}
              style={
                errors.narrative
                  ? { border: "1px solid hsl(var(--destructive))" }
                  : undefined
              }
            />
            {errors.narrative && (
              <p className="text-xs text-destructive mt-1">{errors.narrative}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="meaning">Why does this memory matter?</Label>
            <Textarea
              id="meaning"
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              rows={4}
              className="font-serif resize-y"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emotion">How did you feel?</Label>
            <Input
              id="emotion"
              type="text"
              value={emotion}
              onChange={(e) => setEmotion(e.target.value)}
              placeholder="Calm, joyful, anxious…"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="publishPublicly"
              checked={publishPublicly}
              onCheckedChange={(checked) => setPublishPublicly(checked === true)}
            />
            <Label htmlFor="publishPublicly" className="cursor-pointer font-normal">
              Also publish this memory to the public archive
            </Label>
          </div>

          <div className="flex gap-3">
            <Button
              type="submit"
              variant="outline"
              size="lg"
              disabled={mutation.isPending}
              className="gap-2"
            >
              {!mutation.isPending && <Save className="h-4 w-4" />}
              <span>
                {mutation.isPending ? "Saving…" : memoryToEdit ? "Update memory" : "Save memory"}
              </span>
            </Button>
            {memoryToEdit && onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

