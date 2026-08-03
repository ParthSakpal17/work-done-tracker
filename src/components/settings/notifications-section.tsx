import { SettingsCard, ToggleRow } from "@/components/settings/settings-primitives";
import type { PreferencesRecord } from "@/lib/dto";
import type { PreferencesPatch } from "@/lib/schemas";

export function NotificationsSection({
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
      id="notifications"
      title="Notifications"
      description="Choose which emails ResumeRank AI sends you."
    >
      <ToggleRow
        id="notify-analysis"
        label="Analysis complete"
        description="Email me when a resume analysis finishes."
        checked={preferences.notifyAnalysisComplete}
        disabled={saving}
        onChange={(next) => onSave({ notifyAnalysisComplete: next })}
      />
      <ToggleRow
        id="notify-weekly"
        label="Weekly summary"
        description="A digest of your scores and progress."
        checked={preferences.notifyWeeklySummary}
        disabled={saving}
        onChange={(next) => onSave({ notifyWeeklySummary: next })}
      />
      <ToggleRow
        id="notify-billing"
        label="Billing alerts"
        description="Invoices, renewals and payment failures."
        checked={preferences.notifyBillingAlerts}
        disabled={saving}
        onChange={(next) => onSave({ notifyBillingAlerts: next })}
      />
      <ToggleRow
        id="notify-security"
        label="Security alerts"
        description="New sign-ins and credential changes."
        checked={preferences.notifySecurityAlerts}
        disabled={saving}
        onChange={(next) => onSave({ notifySecurityAlerts: next })}
      />
      <ToggleRow
        id="notify-product"
        label="Product updates"
        description="Occasional news about new features."
        checked={preferences.notifyProductEmails}
        disabled={saving}
        onChange={(next) => onSave({ notifyProductEmails: next })}
      />
    </SettingsCard>
  );
}
