import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SettingsCard, ToggleRow } from "@/components/settings/settings-primitives";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTheme } from "@/components/theme-provider";
import type { PreferencesRecord } from "@/lib/dto";
import type { PreferencesPatch } from "@/lib/schemas";
import { LANGUAGE_OPTIONS, THEME_VALUES, TIMEZONE_OPTIONS } from "@/lib/settings/catalog";

function resolveTheme(value: string): "light" | "dark" {
  if (value === "light" || value === "dark") return value;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppearanceSection({
  preferences,
  saving,
  onSave,
}: {
  preferences: PreferencesRecord;
  saving: boolean;
  onSave: (patch: PreferencesPatch) => void;
}) {
  const { setTheme } = useTheme();
  const [theme, setThemeValue] = useState<string>(preferences.theme);
  const [language, setLanguage] = useState(preferences.language);
  const [timezone, setTimezone] = useState(preferences.timezone);

  useEffect(() => {
    setThemeValue(preferences.theme);
    setLanguage(preferences.language);
    setTimezone(preferences.timezone);
  }, [preferences.theme, preferences.language, preferences.timezone]);

  const apply = () => {
    setTheme(resolveTheme(theme));
    onSave({ theme: theme as "light" | "dark" | "system", language, timezone });
  };

  return (
    <>
      <SettingsCard
        id="appearance"
        title="Appearance & language"
        description="Theme, language and timezone are stored with your account."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="theme">Theme</Label>
            <Select value={theme} onValueChange={setThemeValue}>
              <SelectTrigger id="theme">
                <SelectValue placeholder="Theme" />
              </SelectTrigger>
              <SelectContent>
                {THEME_VALUES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value === "system" ? "Match system" : value === "dark" ? "Dark" : "Light"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="language">Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger id="language">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="timezone">Timezone</Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger id="timezone">
                <SelectValue placeholder="Timezone" />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONE_OPTIONS.map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={apply} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          Save appearance
        </Button>
      </SettingsCard>

      <SettingsCard
        id="accessibility"
        title="Accessibility"
        description="Applies to animations, contrast and text size across the app."
      >
        <ToggleRow
          id="reduce-motion"
          label="Reduce motion"
          description="Minimise transitions and animated charts."
          checked={preferences.reduceMotion}
          disabled={saving}
          onChange={(next) => onSave({ reduceMotion: next })}
        />
        <ToggleRow
          id="high-contrast"
          label="High contrast"
          description="Stronger borders and text contrast."
          checked={preferences.highContrast}
          disabled={saving}
          onChange={(next) => onSave({ highContrast: next })}
        />
        <ToggleRow
          id="larger-text"
          label="Larger text"
          description="Increase the base font size."
          checked={preferences.largerText}
          disabled={saving}
          onChange={(next) => onSave({ largerText: next })}
        />
      </SettingsCard>
    </>
  );
}
