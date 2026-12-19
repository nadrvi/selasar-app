/* eslint-disable react-hooks/set-state-in-effect */
import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./data/firebase";
import { apiFirebaseSession, fetchCurrentUserProfile } from "./services/api";
import { clearAuthSession, hasStoredSession, isAuthSessionExpired, installSessionActivityTracker, touchAuthSession } from "./utils/authSession";
import { ThemeProvider } from "./context/ThemeContext";
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Beranda = lazy(() => import("./pages/Beranda"));
const Searching = lazy(() => import("./pages/Searching"));
const Profile = lazy(() => import("./pages/Profile"));
const Map = lazy(() => import("./pages/Map"));
const Settings = lazy(() => import("./pages/Settings"));
const Landing = lazy(() => import("./pages/Landing"));

function PageFallback() {
  return (
    <div className="min-h-screen bg-[#EDE8DE] dark:bg-[#1F1B18] flex items-center justify-center">
      <div className="text-sm font-semibold text-[#594A42] dark:text-[#F5F2EB]">
        Memuat...
      </div>
    </div>
  );
}

function LazyPage({ children }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (hasStoredSession() && !isAuthSessionExpired()) {
      touchAuthSession();
    }
  }, [pathname]);

  return null;
}

async function restoreSessionIfPossible() {
  try {
    const profile = await fetchCurrentUserProfile();
    if (profile?.success && profile?.data) {
      touchAuthSession();
      return true;
    }
  } catch {
    // Backend session expired or is unavailable; try Firebase persistence below.
  }

  return await new Promise((resolve) => {
    let resolved = false;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (resolved) return;
      resolved = true;
      unsubscribe();

      if (!firebaseUser) {
        clearAuthSession();
        resolve(false);
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken(true);
        const session = await apiFirebaseSession({ id_token: idToken });
        if (!session?.success || !session?.token || !session?.data) {
          clearAuthSession();
          resolve(false);
          return;
        }
        localStorage.setItem("authToken", session.token);
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("selasarUser", JSON.stringify({
          id: session.data.id,
          name: firebaseUser.displayName || session.data.display_name || session.data.username,
          username: session.data.username,
          email: session.data.email,
          uid: firebaseUser.uid,
          role: session.data.role || "user",
          photo: session.data.avatar_url || firebaseUser.photoURL || null,
        }));
        touchAuthSession();
        resolve(true);
      } catch {
        clearAuthSession();
        resolve(false);
      }
    });
  });
}

function LandingRoute() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    if (isAuthSessionExpired()) {
      clearAuthSession();
      signOut(auth).catch(() => {});
      if (active) setStatus("guest");
      return;
    }
    if (!hasStoredSession()) {
      if (active) setStatus("guest");
      return;
    }

    restoreSessionIfPossible()
      .then((authenticated) => {
        if (!active) return;
        if (authenticated) {
          setStatus("authenticated");
        } else {
          setStatus("guest");
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus("guest");
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="min-h-screen bg-[#EDE8DE] dark:bg-[#1F1B18]" />
    );
  }
  return status === "authenticated"
    ? <Navigate to="/beranda" replace />
    : <LazyPage><Landing /></LazyPage>;
}

function ProtectedRoute({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    const expiresWithoutActivity = isAuthSessionExpired();
    if (expiresWithoutActivity) {
      clearAuthSession();
      signOut(auth).catch(() => {});
      if (active) setStatus("guest");
      return;
    }

    if (!hasStoredSession()) {
      if (active) setStatus("guest");
      return;
    }

    restoreSessionIfPossible()
      .then((authenticated) => {
        if (!active) return;
        if (authenticated) {
          setStatus("authenticated");
        } else {
          setStatus("guest");
        }
      })
      .catch(() => {
        if (!active) return;
        clearAuthSession();
        setStatus("guest");
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="min-h-screen bg-[#EDE8DE] dark:bg-[#1F1B18] flex items-center justify-center">
        <div className="text-sm font-semibold text-[#594A42] dark:text-[#F5F2EB]">
          Memeriksa sesi...
        </div>
      </div>
    );
  }

  return status === "authenticated" ? children : <Navigate to="/login" replace />;
}

function SessionActivityTracker() {
  useEffect(() => {
    const removeActivityListeners = installSessionActivityTracker();
    const handleSessionExpired = () => window.location.replace("/login");
    window.addEventListener("selasar-session-expired", handleSessionExpired);
    const interval = window.setInterval(() => {
      if (!hasStoredSession()) return;
      if (!isAuthSessionExpired()) return;
      clearAuthSession();
      signOut(auth).catch(() => {});
      window.location.replace("/login");
    }, 60 * 1000);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("selasar-session-expired", handleSessionExpired);
      removeActivityListeners();
    };
  }, []);
  return null;
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <SessionActivityTracker />
        <ScrollToTop />
        <div className="font-sans text-gray-900 dark:text-gray-100 transition-colors duration-500 min-h-screen">
          <Routes>
            <Route path="/" element={<LandingRoute />} />
            <Route path="/login" element={<LazyPage><Login /></LazyPage>} />
            <Route path="/register" element={<LazyPage><Register /></LazyPage>} />
            <Route path="/beranda" element={<ProtectedRoute><LazyPage><Beranda /></LazyPage></ProtectedRoute>} />
            <Route path="/searching" element={<ProtectedRoute><LazyPage><Searching /></LazyPage></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><LazyPage><Profile /></LazyPage></ProtectedRoute>} />
            <Route path="/map" element={<ProtectedRoute><LazyPage><Map /></LazyPage></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><LazyPage><Settings /></LazyPage></ProtectedRoute>} />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;