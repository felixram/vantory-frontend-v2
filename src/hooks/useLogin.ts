import { useCallback } from "react";
import { trpc } from "@/lib/trpc";

export function useLogin() {
  const utils = trpc.useUtils();

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async () => {
      await utils.auth.current.refetch();
    },
  });

  const login = useCallback(
    (email: string, password: string) => {
      return loginMutation.mutateAsync({ email, password });
    },
    [loginMutation]
  );

  return {
    login,
    isLoggingIn: loginMutation.isPending,
    error: loginMutation.error,
  };
}
