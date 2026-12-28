import type { useNavigate } from "@tanstack/react-router";

export type NavigateFn = ReturnType<typeof useNavigate>;

export function buildContentUrlById(id: number): string {
  return `/content/${id}`;
}

export function navigateToContentById(navigate: NavigateFn, id: number): void {
  void navigate({ to: buildContentUrlById(id) });
}
