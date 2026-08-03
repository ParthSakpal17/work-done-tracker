import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ApiKeyIssued } from "@/lib/dto";
import { errorMessage } from "@/lib/format";
import { SETTINGS_KEY, settingsOverviewQuery } from "@/lib/queries";
import type {
  ChangePasswordInput,
  ConnectAccountInput,
  CreateApiKeyInput,
  DeleteAccountInput,
  PreferencesPatch,
} from "@/lib/schemas";
import {
  changePassword,
  connectAccount,
  createApiKey,
  deleteApiKey,
  deleteMyAccount,
  disconnectAccount,
  exportMyData,
  revokeApiKey,
  revokeOtherSessions,
  revokeSession,
  updatePreferences,
} from "@/lib/settings.functions";

/**
 * Single entry point for every settings mutation. Sections stay presentational
 * and never talk to server functions directly.
 */
export function useSettings() {
  const queryClient = useQueryClient();
  const overview = useQuery(settingsOverviewQuery);

  const refresh = () => queryClient.invalidateQueries({ queryKey: [SETTINGS_KEY] });

  const fail = (error: unknown) => toast.error(errorMessage(error));

  const preferences = useMutation({
    mutationFn: (patch: PreferencesPatch) => updatePreferences({ data: patch }),
    onSuccess: async () => {
      await refresh();
      toast.success("Preferences saved");
    },
    onError: fail,
  });

  const password = useMutation({
    mutationFn: (input: ChangePasswordInput) => changePassword({ data: input }),
    onSuccess: async () => {
      await refresh();
      toast.success("Password updated");
    },
    onError: fail,
  });

  const newApiKey = useMutation<ApiKeyIssued, unknown, CreateApiKeyInput>({
    mutationFn: (input) => createApiKey({ data: input }),
    onSuccess: async () => {
      await refresh();
      toast.success("API key created");
    },
    onError: fail,
  });

  const revokeKey = useMutation({
    mutationFn: (id: string) => revokeApiKey({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      toast.success("API key revoked");
    },
    onError: fail,
  });

  const removeKey = useMutation({
    mutationFn: (id: string) => deleteApiKey({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      toast.success("API key deleted");
    },
    onError: fail,
  });

  const endSession = useMutation({
    mutationFn: (id: string) => revokeSession({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Device signed out");
    },
    onError: fail,
  });

  const endOtherSessions = useMutation({
    mutationFn: () => revokeOtherSessions(),
    onSuccess: async () => {
      await refresh();
      toast.success("Other devices signed out");
    },
    onError: fail,
  });

  const connect = useMutation({
    mutationFn: (input: ConnectAccountInput) => connectAccount({ data: input }),
    onSuccess: async () => {
      await refresh();
      toast.success("Account connected");
    },
    onError: fail,
  });

  const disconnect = useMutation({
    mutationFn: (provider: string) => disconnectAccount({ data: { provider } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Account disconnected");
    },
    onError: fail,
  });

  const exportData = useMutation({
    mutationFn: () => exportMyData(),
    onSuccess: (result) => {
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = result.fileName;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    },
    onError: fail,
  });

  const deleteAccount = useMutation({
    mutationFn: (input: DeleteAccountInput) => deleteMyAccount({ data: input }),
    onError: fail,
  });

  return {
    overview,
    preferences,
    password,
    newApiKey,
    revokeKey,
    removeKey,
    endSession,
    endOtherSessions,
    connect,
    disconnect,
    exportData,
    deleteAccount,
  };
}

export type SettingsController = ReturnType<typeof useSettings>;
