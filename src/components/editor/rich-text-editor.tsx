import { Bold, Italic, Link2, List, ListOrdered, Underline } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { sanitizeRichText } from "@/lib/jobs/rich-text";
import { cn } from "@/lib/utils";

type Command = {
  label: string;
  icon: typeof Bold;
  command: string;
  value?: string;
};

const COMMANDS: Command[][] = [
  [
    { label: "Bold", icon: Bold, command: "bold" },
    { label: "Italic", icon: Italic, command: "italic" },
    { label: "Underline", icon: Underline, command: "underline" },
  ],
  [
    { label: "Bullet list", icon: List, command: "insertUnorderedList" },
    { label: "Numbered list", icon: ListOrdered, command: "insertOrderedList" },
  ],
];

/**
 * Dependency-free rich text editor. Emits sanitised HTML so the same value is
 * safe to store, render and convert to plain text for AI/keyword processing.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "Paste or write the job description…",
  ariaLabel = "Rich text editor",
  invalid,
  className,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  invalid?: boolean;
  className?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Only sync inbound values that differ, so the caret is never reset mid-typing.
  useEffect(() => {
    const node = editorRef.current;
    if (node && node.innerHTML !== value) node.innerHTML = value;
  }, [value]);

  const emit = () => {
    const node = editorRef.current;
    if (node) onChange(sanitizeRichText(node.innerHTML));
  };

  const run = (command: Command) => {
    editorRef.current?.focus();
    document.execCommand(command.command, false, command.value);
    emit();
  };

  const addLink = () => {
    const url = window.prompt("Link URL (https://…)");
    if (!url || !/^https?:\/\//i.test(url)) return;
    editorRef.current?.focus();
    document.execCommand("createLink", false, url);
    emit();
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring/40",
        invalid && "border-destructive",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-1.5">
        {COMMANDS.map((group, index) => (
          <div key={index} className="flex items-center gap-1">
            {index > 0 ? <Separator orientation="vertical" className="mx-1 h-5" /> : null}
            {group.map((command) => (
              <Button
                key={command.command}
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={command.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => run(command)}
              >
                <command.icon className="size-4" aria-hidden="true" />
              </Button>
            ))}
          </div>
        ))}
        <Separator orientation="vertical" className="mx-1 h-5" />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Insert link"
          onMouseDown={(event) => event.preventDefault()}
          onClick={addLink}
        >
          <Link2 className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div
        ref={editorRef}
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        aria-invalid={invalid ? true : undefined}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={emit}
        onPaste={(event) => {
          // Paste as plain text so external markup never enters the document.
          event.preventDefault();
          const text = event.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
          emit();
        }}
        className={cn(
          "prose-job max-h-[45vh] min-h-40 overflow-y-auto px-3 py-2 text-sm text-foreground outline-none",
          "empty:before:pointer-events-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]",
        )}
      />
    </div>
  );
}
