import { SETTINGS_SECTIONS } from "@/lib/settings/catalog";
import { cn } from "@/lib/utils";

/** Anchor navigation for the settings page sections. */
export function SettingsNav({ className }: { className?: string }) {
  return (
    <nav aria-label="Settings sections" className={cn("text-sm", className)}>
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {SETTINGS_SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="block whitespace-nowrap rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
