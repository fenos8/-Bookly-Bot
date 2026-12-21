import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { I18nProvider } from "@/lib/i18n";

const Landing = lazy(() => import("@/pages/Landing"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Login").then((module) => ({ default: module.Register })));
const Bookings = lazy(() => import("@/pages/Bookings"));
const Calendar = lazy(() => import("@/pages/Calendar"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-background text-sm text-muted-foreground" role="status" aria-live="polite">
      <span className="inline-flex items-center gap-2">
        <span className="size-4 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
        Bookly
      </span>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/app" element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </I18nProvider>
  );
}
