import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { I18nProvider } from "@/lib/i18n";
import Bookings from "@/pages/Bookings";
import Calendar from "@/pages/Calendar";
import Dashboard from "@/pages/Dashboard";
import Landing from "@/pages/Landing";
import Login, { Register } from "@/pages/Login";

export default function App() {
  return (
    <I18nProvider>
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
    </I18nProvider>
  );
}
