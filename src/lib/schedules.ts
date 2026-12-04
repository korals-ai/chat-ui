import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";

import { useApiClient, type ApiError } from "@/auth/apiClient";
import type { Visibility } from "@/types";

export type PauseReason =
  | "member"
  | "failures"
  | "no_credit"
  | "owner_left"
  | "bad_rule";

export interface ScheduleCreate {
  client_request_id: string;
  name: string;
  prompt: string;
  cron?: string;
  at?: string;
  timezone: string;
  visibility: Visibility;
}

interface ScheduleUpdate {
  name: string;
  prompt: string;
  cron?: string;
  at?: string;
  timezone: string;
}

export interface ScheduleRun {
  scheduled_for: string;
  trigger: "scheduled" | "manual";
  status: "pending" | "fired" | "failed" | "skipped";
  reason: string | null;
  chat_id: string;
  attempts: number;
  completed_at: string | null;
}

export interface Schedule {
  id: string;
  name: string;
  prompt: string;
  cron: string | null;
  at: string | null;
  timezone: string;
  visibility: Visibility;
  owner_user_id: string;
  mine: boolean;
  client_request_id: string | null;
  next_run_at: string | null;
  paused: boolean;
  pause_reason: PauseReason | null;
  created_at: string;
  last_run: ScheduleRun | null;
}

export interface ScheduleList {
  schedules: Schedule[];
  used: number;
  max: number;
}

interface ScheduleRunsResponse {
  runs: ScheduleRun[];
}

const SCHEDULES_KEY = ["schedules"] as const;

const scheduleRunsKey = (scheduleId: string) =>
  ["schedules", scheduleId, "runs"] as const;

export function useSchedules(): UseQueryResult<ScheduleList, ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<ScheduleList, ApiError>({
    queryKey: SCHEDULES_KEY,
    queryFn: () => api.get<ScheduleList>("/api/schedules"),
    enabled: auth.isAuthenticated,
  });
}

export function useScheduleRuns(
  scheduleId: string,
): UseQueryResult<ScheduleRun[], ApiError> {
  const auth = useAuth();
  const api = useApiClient();
  return useQuery<ScheduleRun[], ApiError>({
    queryKey: scheduleRunsKey(scheduleId),
    queryFn: async () =>
      (
        await api.get<ScheduleRunsResponse>(
          `/api/schedules/${encodeURIComponent(scheduleId)}/runs`,
        )
      ).runs,
    enabled: auth.isAuthenticated,
  });
}

function schedulePath(scheduleId: string, action?: string): string {
  const base = `/api/schedules/${encodeURIComponent(scheduleId)}`;
  return action ? `${base}/${action}` : base;
}

function useInvalidateSchedules(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: SCHEDULES_KEY });
}

export function useCreateSchedule() {
  const api = useApiClient();
  const invalidate = useInvalidateSchedules();
  return useMutation<Schedule, ApiError, ScheduleCreate>({
    mutationFn: (body) => api.post<Schedule>("/api/schedules", body),
    onSettled: invalidate,
  });
}

export function useUpdateSchedule() {
  const api = useApiClient();
  const invalidate = useInvalidateSchedules();
  return useMutation<
    Schedule,
    ApiError,
    { scheduleId: string; body: ScheduleUpdate }
  >({
    mutationFn: ({ scheduleId, body }) =>
      api.patch<Schedule>(schedulePath(scheduleId), body),
    onSettled: invalidate,
  });
}

type ScheduleAction = "pause" | "resume" | "run-now";

export function useScheduleAction() {
  const api = useApiClient();
  const invalidate = useInvalidateSchedules();
  return useMutation<
    Schedule,
    ApiError,
    { scheduleId: string; action: ScheduleAction }
  >({
    mutationFn: ({ scheduleId, action }) =>
      api.post<Schedule>(schedulePath(scheduleId, action), {}),
    onSettled: invalidate,
  });
}

export function useDeleteSchedule() {
  const api = useApiClient();
  const invalidate = useInvalidateSchedules();
  return useMutation<void, ApiError, string>({
    mutationFn: (scheduleId) => api.del<void>(schedulePath(scheduleId)),
    onSettled: invalidate,
  });
}
