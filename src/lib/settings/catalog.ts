/**
 * Client-safe settings catalog: option lists and section metadata shared by the
 * UI, the schemas and the service layer. No runtime dependency on server code.
 */

export const THEME_VALUES = ["light", "dark", "system"] as const;
export type ThemePreference = (typeof THEME_VALUES)[number];

export const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "pt", label: "Português" },
  { value: "hi", label: "हिन्दी" },
  { value: "ja", label: "日本語" },
] as const;

export const LANGUAGE_VALUES = LANGUAGE_OPTIONS.map((option) => option.value) as unknown as [
  string,
  ...string[],
];

export const TIMEZONE_OPTIONS = [
  "UTC",
  "America/Los_Angeles",
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Australia/Sydney",
] as const;

export const RETENTION_OPTIONS = [
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 180, label: "6 months" },
  { value: 365, label: "1 year" },
  { value: 1095, label: "3 years" },
] as const;

export const API_KEY_SCOPES = [
  { value: "resumes:read", label: "Read resumes" },
  { value: "resumes:write", label: "Upload & manage resumes" },
  { value: "jobs:read", label: "Read job descriptions" },
  { value: "jobs:write", label: "Manage job descriptions" },
  { value: "analyses:read", label: "Read analyses" },
  { value: "analyses:run", label: "Run analyses" },
] as const;

export const API_KEY_SCOPE_VALUES = API_KEY_SCOPES.map((scope) => scope.value) as unknown as [
  string,
  ...string[],
];

/** Providers the app can link. Availability is resolved at runtime. */
export const CONNECTABLE_PROVIDERS = [
  { value: "google", label: "Google", description: "Sign in and sync your profile details." },
  { value: "linkedin", label: "LinkedIn", description: "Import job postings you saved." },
  { value: "indeed", label: "Indeed", description: "Import job postings from Indeed." },
  { value: "github", label: "GitHub", description: "Attach project evidence to analyses." },
] as const;

export const CONNECTABLE_PROVIDER_VALUES = CONNECTABLE_PROVIDERS.map(
  (provider) => provider.value,
) as unknown as [string, ...string[]];

export const SETTINGS_SECTIONS = [
  { id: "account", label: "Account" },
  { id: "appearance", label: "Appearance" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
  { id: "privacy", label: "Privacy" },
  { id: "api-keys", label: "API keys" },
  { id: "sessions", label: "Sessions" },
  { id: "connections", label: "Connected accounts" },
  { id: "audit", label: "Audit log" },
  { id: "danger", label: "Data & account" },
] as const;

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];

export function languageLabel(value: string): string {
  return LANGUAGE_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function providerLabel(value: string): string {
  return CONNECTABLE_PROVIDERS.find((provider) => provider.value === value)?.label ?? value;
}
