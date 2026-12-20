import { useQuery } from "@tanstack/react-query";
import { apiGet } from "./api";
import type { Me, Service, Staff } from "./types";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => apiGet<Me>("/auth/me"), retry: false, staleTime: 30_000 });
export const useServices = () => useQuery({ queryKey: ["services"], queryFn: () => apiGet<Service[]>("/services") });
export const useStaff = () => useQuery({ queryKey: ["staff"], queryFn: () => apiGet<Staff[]>("/staff") });

/** Me is guaranteed inside the authenticated shell. */
export function useBiz() {
  const { data } = useMe();
  return {
    me: data!,
    currency: data?.business.settings.currency ?? "USD",
    isOwner: data?.user.role === "owner",
    today: data?.today ?? new Date().toISOString().slice(0, 10),
  };
}
