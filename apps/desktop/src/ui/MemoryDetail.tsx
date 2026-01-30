import React from "react";
import { marked } from "marked";
import type { Memory } from "../api/memory";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Pencil } from "lucide-react";

interface Props {
  memories: Memory[];
  selectedId: number;
  onClose: () => void;
  onSelectId: (id: number | null) => void;
  onEdit?: (memory: Memory) => void;
}

export const MemoryDetail: React.FC<Props> = ({
  memories,
  selectedId,
  onClose,
  onSelectId,
  onEdit,
}) => {
  const index = memories.findIndex((m) => m.id === selectedId);
  const memory = index >= 0 ? memories[index] : undefined;

  if (!memory) {
    return null;
  }

  const prevId = index > 0 ? memories[index - 1].id : null;
  const nextId = index < memories.length - 1 ? memories[index + 1].id : null;

  const bodyHtml = marked(memory.body_markdown || "");

  return (
    <Dialog open={true} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto p-0 bg-background border-border shadow-xl rounded-lg">
        <div className="p-6 bg-background">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl leading-tight">
              {memory.title}
            </DialogTitle>
            <div className="text-sm text-muted-foreground mt-2">
              <span>{memory.occurred_at}</span>
              {memory.author_age_years != null && (
                <span className="ml-2">(age {memory.author_age_years})</span>
              )}
            </div>
          </DialogHeader>

          <section
            className="mt-6 font-serif text-lg leading-relaxed prose prose-slate max-w-none"
            dangerouslySetInnerHTML={{
              __html: bodyHtml,
            }}
          />
        </div>

        <DialogFooter className="flex-col sm:flex-row justify-between items-start gap-4 px-6 pb-6 pt-4 border-t">
          <div className="text-xs text-muted-foreground space-y-1">
            <div>Created at: {new Date(memory.created_at).toLocaleString()}</div>
            <div>Last updated: {new Date(memory.updated_at).toLocaleString()}</div>
          </div>
          <div className="flex gap-2">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onEdit(memory);
                  onClose();
                }}
              >
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={!prevId}
              onClick={() => prevId && onSelectId(prevId)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!nextId}
              onClick={() => nextId && onSelectId(nextId)}
            >
              Next
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

