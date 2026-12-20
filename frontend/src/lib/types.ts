// Hand-written mirrors of backend/models/schemas.py — keep in sync.
export type Role = "owner" | "staff";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
export type Lang = "ru" | "en";

export interface DaySchedule {
  enabled: boolean;
  start: string;
  end: string;
  break_start: string | null;
  break_end: string | null;
}

export interface BusinessSettings {
  booking_mode: "full" | "simple";
  slot_step: number;
  min_notice_minutes: number;
  max_days_ahead: number;
  cancellation_hours: number;
  allow_client_cancel: boolean;
  auto_confirm: boolean;
  reminder_confirmation: boolean;
  reminder_24h: boolean;
  reminder_2h: boolean;
  currency: string;
  bot_language: Lang;
  timezone: string;
  bot_welcome: string;
  working_hours: DaySchedule[];
}

export interface Business {
  id: string;
  name: string;
  type: string;
  phone: string;
  address: string;
  settings: BusinessSettings;
}

export interface UserOut {
  id: string;
  email: string;
  name: string;
  role: Role;
  staff_id: string | null;
}

export interface Me {
  user: UserOut;
  business: Business;
  today: string;
  now_time: string;
}

export interface Staff {
  id: string;
  name: string;
  position: string;
  color: string;
  avatar_url: string;
  phone: string;
  service_ids: string[];
  schedule: DaySchedule[];
  active: boolean;
  login_email: string | null;
}

export interface StaffIn extends Omit<Staff, "id" | "login_email"> {
  login_email: string | null;
  login_password: string | null;
}

export interface ServiceIn {
  name: string;
  category: string;
  duration: number;
  price: number;
  description: string;
  active: boolean;
}

export interface Service extends ServiceIn {
  id: string;
}

export interface ClientIn {
  name: string;
  phone: string;
  email: string;
  telegram_username: string;
  notes: string;
}

export interface Client extends ClientIn {
  id: string;
  telegram_chat_id: string | null;
  created_at: string;
}

export interface ClientWithStats extends Client {
  visits: number;
  total_spent: number;
  last_visit: string | null;
  bookings_count: number;
}

export interface ClientDetail {
  client: ClientWithStats;
  bookings: Booking[];
}

export interface Booking {
  id: string;
  client_id: string;
  client_name: string;
  client_phone: string;
  service_id: string;
  service_name: string;
  staff_id: string;
  staff_name: string;
  date: string;
  start_time: string;
  end_time: string;
  duration: number;
  price: number;
  status: BookingStatus;
  source: "admin" | "telegram";
  notes: string;
  created_at: string;
}

export interface BookingIn {
  client_id: string | null;
  client_name: string | null;
  client_phone: string | null;
  service_id: string;
  staff_id: string | null;
  date: string;
  start_time: string;
  notes: string;
}

export interface Slot {
  time: string;
  staff_ids: string[];
}

export interface Notification {
  id: string;
  booking_id: string;
  client_name: string;
  kind: "confirmation" | "reminder_24h" | "reminder_2h" | "cancellation";
  channel: "telegram" | "none";
  send_at: string;
  status: "pending" | "sent" | "skipped" | "cancelled";
  text: string;
  sent_at: string | null;
}

export interface BotButton {
  text: string;
  data: string;
}

export interface BotMessage {
  id: string;
  chat_id: string;
  sender: "bot" | "user";
  text: string;
  buttons: BotButton[][];
  created_at: string;
}

export interface BotChat {
  chat_id: string;
  first_name: string;
  username: string;
  last_text: string;
  updated_at: string;
}

export interface SeriesPoint {
  date: string;
  revenue: number;
  bookings: number;
}

export interface NamedStat {
  id: string;
  name: string;
  bookings: number;
  completed: number;
  revenue: number;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface Dashboard {
  today_bookings: number;
  today_expected: number;
  month_revenue: number;
  month_bookings: number;
  new_clients_month: number;
  cancellation_rate: number;
  upcoming: Booking[];
  revenue_series: SeriesPoint[];
  status_breakdown: StatusCount[];
  top_services: NamedStat[];
}

export interface Report {
  date_from: string;
  date_to: string;
  totals: {
    bookings: number;
    completed: number;
    cancelled: number;
    no_show: number;
    revenue: number;
    avg_check: number;
    new_clients: number;
    telegram_share: number;
  };
  by_service: NamedStat[];
  by_staff: NamedStat[];
  by_weekday: StatusCount[];
  daily: SeriesPoint[];
}