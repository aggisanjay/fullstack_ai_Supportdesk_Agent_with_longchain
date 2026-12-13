import { apiGet, apiPost, BACKEND_URL } from "@/lib/api";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppLoadingScreen from "@/components/common/AppLoadingScreen";
import { AuthContext, useAuth, type User } from "./auth";

type MeResponse = { user: User };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchUser() {
    try {
      const res = await apiGet<MeResponse>("/auth/me");
      setUser(res.ok && res.data?.user ? res.data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUser();
  }, []);

  async function logout() {
    await apiPost("/auth/logout");
    setUser(null);
  }

  function loginWithPopup(onSuccess: () => void, onFailure: (message: string) => void) {
    const width = 520;
    const height = 660;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;

    const popup = window.open(
      `${BACKEND_URL}/auth/login`,
      "ScalekitAuthModal",
      `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`
    );

    if (!popup) {
      onFailure("Allow popups for SupportDesk and try again.");
      return;
    }

    const backendOrigin = new URL(BACKEND_URL || "/", window.location.origin).origin;
    let finished = false;
    let checking = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const cleanup = () => {
      finished = true;
      if (interval) clearInterval(interval);
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("focus", handleFocus);
    };

    // Returning focus or closing the popup does not establish a session.
    // Only navigate after the API confirms that the browser has a valid cookie.
    const checkSession = async (final: boolean) => {
      if (checking || finished) return;
      checking = true;
      try {
        const res = await apiGet<MeResponse>("/auth/me");
        if (res.ok && res.data?.user) {
          cleanup();
          setUser(res.data.user);
          onSuccess();
        } else if (final) {
          cleanup();
          onFailure("Sign-in didn’t finish. Please try again or contact your workspace administrator.");
        }
      } catch {
        if (final) {
          cleanup();
          onFailure("Couldn’t reach SupportDesk to confirm your session. Please try again.");
        }
      } finally {
        checking = false;
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin === backendOrigin && event.source === popup && event.data?.type === "SCALEKIT_AUTH_SUCCESS") {
        void checkSession(true);
      }
    };

    const handleFocus = () => {
      setTimeout(() => { void checkSession(false); }, 500);
    };

    window.addEventListener("message", handleMessage);
    window.addEventListener("focus", handleFocus);
    interval = setInterval(() => {
      try {
        if (popup.closed) void checkSession(true);
      } catch {
        // Some identity providers isolate their windows. The focus handler also checks the session.
      }
    }, 1000);
  }

  return (
    <AuthContext.Provider value={{ user, loading, logout, loginWithPopup, refetchUser: fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/", { replace: true, state: { from: location.pathname } });
    }
  }, [loading, navigate, user, location.pathname]);

  if (loading) {
    return (
      <AppLoadingScreen
        isLoading={true}
        customMessage="Verifying SupportDesk Session..."
      />
    );
  }
  if (!user) return null;

  return <>{children}</>;
}
