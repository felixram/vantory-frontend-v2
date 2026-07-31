import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/lib/trpc";

const ELEVATED_ROLES = new Set(["ADMIN", "MANAGER"]);

export function useAuth() {
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading,
    isError,
  } = trpc.auth.current.useQuery(undefined, {
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      queryClient.clear();
    },
  });

  const logout = useCallback(() => logoutMutation.mutateAsync(), [logoutMutation]);

  return {
    user,
    isLoading,
    isAuthenticated: !isError && !!user,
    logout,
    isLoggingOut: logoutMutation.isPending,
    isAdmin: user?.role === "ADMIN",
    isElevated: !!user?.role && ELEVATED_ROLES.has(user.role),
  };
}
