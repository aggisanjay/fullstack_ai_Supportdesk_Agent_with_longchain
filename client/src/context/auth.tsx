import { createContext, useContext } from "react";

export type User = {
  id: string;
  email: string;
  name?: string;
};

type AuthContextVal = {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  loginWithPopup: (onSuccess: () => void, onFailure: (message: string) => void) => void;
  refetchUser: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextVal | null>(null);

export function useAuth() {
  const contextVal = useContext(AuthContext);

  if (!contextVal) throw new Error("useAuth must be used inside AuthProvider");

  return contextVal;
}
