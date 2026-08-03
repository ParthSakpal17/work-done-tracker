import { SettingsCard, ToggleRow } from "@/components/settings/settings-primitives";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PreferencesRecord } from "@/lib/dto";
import type { PreferencesPatch } from "@/lib/schemas";
import { RETENTION_OPTIONS } from "@/lib/settings/catalog";

export function PrivacySection({
  preferences,
  saving,
  onSave,
}: {
  preferences: PreferencesRecord;
  saving: boolean;
  onSave: (patch: PreferencesPatch) => void;
}) {
  return (
    <SettingsCard
      id="privacy"
      title="Privacy"
      description="Control how your data is used and how long it is kept."
    >
      <ToggleRow
        id="privacy-discoverable"
        label="Discoverable profile"
        description="Allow recruiters using ResumeRank AI to find your profile."
        checked={preferences.privacyProfileDiscoverable}
        disabled={saving}
        onChange={(next) => onSave({ privacyProfileDiscoverable: next })}
      />
      <ToggleRow
        id="privacy-analytics"
        label="Usage analytics"
        description="Share anonymised product usage to help improve the app."
        checked={preferences.privacyUsageAnalytics}
        disabled={saving}
        onChange={(next) => onSave({ privacyUsageAnalytics: next })}
      />
      <ToggleRow
        id="privacy-ai"
        label="AI improvement"
        description="Allow anonymised resume text to improve scoring models."
        checked={preferences.privacyAiTraining}
        disabled={saving}
        onChange={(next) => onSave({ privacyAiTraining: next })}
      />

      <div className="space-y-1.5">
        <Label htmlFor="retention">Data retention</Label>
        <Select
          value={String(preferences.privacyRetentionDays)}
          onValueChange={(value) => onSave({ privacyRetentionDays: Number(value) })}
        >
          <SelectTrigger id="retention" className="sm:w-64">
            <SelectValue placeholder="Retention" />
          </SelectTrigger>
          <SelectContent>
            {RETENTION_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Analyses older than this window become eligible for automatic cleanup.
        </p>
      </div>
    </SettingsCard>
  );
}
