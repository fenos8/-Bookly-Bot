import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Lang } from "./types";

const en = {
  app_tagline: "Appointment booking for any business — Telegram bot + admin panel",
  nav_dashboard: "Dashboard", nav_calendar: "Calendar", nav_bookings: "Bookings", nav_clients: "Clients",
  nav_services: "Services", nav_staff: "Staff", nav_reports: "Reports", nav_reminders: "Reminders",
  nav_bot: "Bot simulator", nav_settings: "Settings", nav_section_work: "Workspace", nav_section_manage: "Management",
  sign_in: "Sign in", sign_up: "Create business", sign_out: "Sign out", email: "Email", password: "Password",
  your_name: "Your name", business_name: "Business name", business_type: "Business type", currency: "Currency",
  language: "Language", no_account: "No account yet?", have_account: "Already have an account?",
  demo_accounts: "Demo accounts", demo_hint: "Click to fill — password", demo_account_hint: "Choose an account to fill its email, then enter the shared demo password.", invalid_login: "Invalid email or password",
  login_title: "Welcome back", login_sub: "Open a seeded demo workspace to explore the dashboard, calendar and booking workflows.",
  register_title: "Explore workspace setup", register_sub: "Create a separate demo workspace and explore the onboarding flow.",
  password_hint: "At least 8 characters",
  role_owner: "Owner", role_staff: "Staff",
  theme: "Theme", light: "Light", dark: "Dark", menu: "Menu",
  // landing
  hero_title: "A clear workspace for managing appointments", hero_sub: "A full-stack appointment-management demo with a workspace dashboard, specialist calendar, booking workflows and a simulated Telegram conversation.",
  cta_start: "Open demo", cta_demo: "Create workspace",
  feat_bot: "Booking flow simulator", feat_bot_d: "Explore a Telegram-style service → specialist → time conversation.",
  feat_rules: "Smart rules", feat_rules_d: "Working hours, breaks, notice, horizon and cancellation policy. No double bookings.",
  feat_rem: "Reminder workflow", feat_rem_d: "Preview confirmation and scheduled reminder states in the demo.",
  feat_stats: "Revenue analytics", feat_stats_d: "Bookings, revenue, service performance and status overview.",
  for_any: "For barbershops, salons, clinics, studios, tutors and more",
  portfolio_eyebrow: "FULL-STACK PORTFOLIO DEMO", portfolio_title: "A calmer way to run your schedule", portfolio_sub: "Explore a seeded workspace with a live dashboard, specialist calendar and booking management.", portfolio_footer: "Built with React, TypeScript, FastAPI and MongoDB.",
  // common
  save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", add: "Add", create: "Create", search: "Search…",
  loading: "Loading…", saved: "Saved", error_generic: "Something went wrong", retry: "Retry", close: "Close",
  all: "All", active: "Active", inactive: "Inactive", name: "Name", phone: "Phone", notes: "Notes",
  actions: "Actions", date: "Date", time: "Time", today: "Today", total: "Total", yes: "Yes", no: "No",
  empty_title: "Nothing here yet", load_failed: "Couldn't load data", confirm_delete: "Delete this item?",
  owner_only: "Only the business owner can open this section.", back: "Back", minutes: "min",
  // statuses
  st_pending: "Pending", st_confirmed: "Confirmed", st_completed: "Completed", st_cancelled: "Cancelled", st_no_show: "No-show",
  src_admin: "Admin", src_telegram: "Telegram",
  // dashboard
  dash_title: "Dashboard", dash_sub: "Your business at a glance", kpi_today: "Today's bookings", kpi_expected: "expected",
  kpi_month_rev: "Revenue this month", kpi_month_book: "Bookings this month", kpi_new_clients: "New clients this month",
  kpi_cancel_rate: "Cancel / no-show (30d)", chart_revenue: "Revenue, last 30 days", chart_bookings: "Bookings",
  upcoming: "Upcoming", no_upcoming: "No upcoming bookings", top_services: "Top services (30d)", status_mix: "Status mix (30d)",
  revenue: "Revenue",
  // bookings
  new_booking: "New booking", bookings_sub: "All appointments across your team", client: "Client", service: "Service",
  specialist: "Specialist", any_specialist: "Any available", price: "Price", status: "Status", source: "Source",
  choose_client: "Existing client", new_client: "New client", client_name: "Client name", pick_slot: "Available times",
  no_slots: "No free slots for this day", booking_created: "Booking created", booking_updated: "Booking updated",
  slot_taken: "This time is no longer available", reschedule: "Reschedule", mark: "Mark as", booking_details: "Booking",
  date_from: "From", date_to: "To", select_service_first: "Choose a service to see free times",
  // calendar
  cal_sub: "Team schedule by specialist", day: "Day", week: "Week", prev: "Previous", next: "Next", off_day: "Day off",
  // clients
  clients_sub: "Your client base and visit history", visits: "Visits", spent: "Spent", last_visit: "Last visit",
  visit_history: "Visit history", add_client: "Add client", client_saved: "Client saved", telegram: "Telegram",
  no_history: "No visits yet", cant_delete_client: "Clients with booking history can't be deleted",
  // services
  services_sub: "What clients can book", add_service: "Add service", category: "Category", duration: "Duration",
  description: "Description", service_saved: "Service saved", service_deleted: "Service removed",
  // staff
  staff_sub: "Specialists, their services and weekly schedules", add_staff: "Add specialist", position: "Position",
  color: "Color", avatar_url: "Photo URL", services_provided: "Services provided", schedule: "Weekly schedule",
  break: "Break", working: "Working", staff_login: "Staff login (optional)", staff_login_hint: "Lets this specialist sign in and see only their own bookings.",
  new_password: "Password", staff_saved: "Specialist saved", staff_deleted: "Specialist removed",
  // reports
  reports_sub: "Bookings, revenue and team performance", export_csv: "Export CSV", completed: "Completed",
  avg_check: "Average check", tg_share: "Booked via Telegram", by_service: "By service", by_staff: "By specialist",
  by_weekday: "Bookings by weekday", daily: "Daily dynamics", period_7: "7 days", period_30: "30 days", period_90: "90 days",
  bookings_n: "Bookings", new_clients: "New clients", no_shows: "No-shows",
  // reminders
  reminders_sub: "Preview confirmation and automatic reminder records in the demo workspace", kind: "Type", send_at: "Send at",
  channel: "Channel", send_now: "Send now", sent: "Sent", n_pending: "Scheduled", n_skipped: "No Telegram", n_cancelled: "Cancelled",
  k_confirmation: "Confirmation", k_reminder_24h: "24h reminder", k_reminder_2h: "2h reminder", k_cancellation: "Cancellation",
  reminder_sent: "Marked as sent in demo",
  // bot
  bot_sub: "Explore a simulated client booking conversation inspired by Telegram", bot_persona: "Test client",
  bot_new_chat: "New test chat", bot_reset: "Reset chat", bot_placeholder: "Message", bot_send: "Send",
  bot_chats: "Conversations", bot_hint: "Bookings made here appear in the demo calendar. Telegram messages are not sent; reminder events are simulated in these chats.",
  bot_mode: "Booking flow", bot_online: "bot", bot_start: "Start", first_name: "First name", chat_id: "Chat ID",
  bot_mock: "Simulator — real Telegram Bot API can be connected later",
  // settings
  settings_sub: "Business profile, booking rules and reminders", profile: "Business profile", address: "Address",
  booking_rules: "Booking rules", mode_full: "Service → specialist → time", mode_simple: "Service → time (auto-assign)",
  slot_step: "Slot step (min)", min_notice: "Minimum notice (min)", max_days: "Book up to (days ahead)",
  cancel_hours: "Free cancellation until (hours before)", allow_cancel: "Clients may cancel in the bot",
  auto_confirm: "Auto-confirm bot bookings", working_hours: "Working hours", reminders: "Reminders",
  rem_conf: "Confirmation right after booking", rem_24: "24 hours before", rem_2: "2 hours before",
  bot_settings: "Telegram bot", bot_language: "Bot language", bot_welcome: "Welcome message", timezone: "Time zone",
  bot_welcome_ph: "Leave empty to use the default greeting", settings_saved: "Settings saved",
  mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun",
};

export type DictKey = keyof typeof en;

const ru: Record<DictKey, string> = {
  app_tagline: "Онлайн-запись для любого бизнеса — Telegram-бот и админ-панель",
  nav_dashboard: "Обзор", nav_calendar: "Календарь", nav_bookings: "Записи", nav_clients: "Клиенты",
  nav_services: "Услуги", nav_staff: "Сотрудники", nav_reports: "Отчёты", nav_reminders: "Напоминания",
  nav_bot: "Симулятор бота", nav_settings: "Настройки", nav_section_work: "Работа", nav_section_manage: "Управление",
  sign_in: "Войти", sign_up: "Создать бизнес", sign_out: "Выйти", email: "Email", password: "Пароль",
  your_name: "Ваше имя", business_name: "Название бизнеса", business_type: "Тип бизнеса", currency: "Валюта",
  language: "Язык", no_account: "Ещё нет аккаунта?", have_account: "Уже есть аккаунт?",
  demo_accounts: "Демо-аккаунты", demo_hint: "Нажмите, чтобы заполнить — пароль", demo_account_hint: "Выберите аккаунт, чтобы подставить email, затем введите общий пароль демо-доступа.", invalid_login: "Неверный email или пароль",
  login_title: "С возвращением", login_sub: "Откройте демонстрационное пространство и изучите обзор, календарь и управление записями.",
  register_title: "Изучите создание пространства", register_sub: "Создайте отдельное демо-пространство и познакомьтесь со сценарием регистрации.",
  password_hint: "Минимум 8 символов",
  role_owner: "Владелец", role_staff: "Сотрудник",
  theme: "Тема", light: "Светлая", dark: "Тёмная", menu: "Меню",
  hero_title: "Понятное управление записями клиентов", hero_sub: "Full-stack демо управления записями: рабочая панель, календарь специалистов, сценарии бронирования и симулятор Telegram-диалога.",
  cta_start: "Открыть демо", cta_demo: "Создать пространство",
  feat_bot: "Симулятор записи", feat_bot_d: "Демонстрация диалога в стиле Telegram: услуга → специалист → время.",
  feat_rules: "Умные правила", feat_rules_d: "Часы работы, перерывы, минимальное время, горизонт и политика отмены. Без двойных записей.",
  feat_rem: "Сценарии напоминаний", feat_rem_d: "Демонстрация подтверждений и запланированных напоминаний.",
  feat_stats: "Аналитика выручки", feat_stats_d: "Записи, выручка, популярность услуг и распределение статусов.",
  for_any: "Для барбершопов, салонов, клиник, студий, репетиторов и не только",
  portfolio_eyebrow: "FULL-STACK ДЕМО-ПРОЕКТ", portfolio_title: "Понятное расписание без лишней суеты", portfolio_sub: "Изучите демонстрационное пространство с обзором, календарём специалистов и управлением записями.", portfolio_footer: "Создано на React, TypeScript, FastAPI и MongoDB.",
  save: "Сохранить", cancel: "Отмена", delete: "Удалить", edit: "Изменить", add: "Добавить", create: "Создать", search: "Поиск…",
  loading: "Загрузка…", saved: "Сохранено", error_generic: "Что-то пошло не так", retry: "Повторить", close: "Закрыть",
  all: "Все", active: "Активна", inactive: "Неактивна", name: "Имя", phone: "Телефон", notes: "Заметки",
  actions: "Действия", date: "Дата", time: "Время", today: "Сегодня", total: "Итого", yes: "Да", no: "Нет",
  empty_title: "Здесь пока пусто", load_failed: "Не удалось загрузить данные", confirm_delete: "Удалить этот элемент?",
  owner_only: "Этот раздел доступен только владельцу бизнеса.", back: "Назад", minutes: "мин",
  st_pending: "Ожидает", st_confirmed: "Подтверждена", st_completed: "Завершена", st_cancelled: "Отменена", st_no_show: "Неявка",
  src_admin: "Админ", src_telegram: "Telegram",
  dash_title: "Обзор", dash_sub: "Ваш бизнес в одном окне", kpi_today: "Записей сегодня", kpi_expected: "ожидается",
  kpi_month_rev: "Выручка за месяц", kpi_month_book: "Записей за месяц", kpi_new_clients: "Новых клиентов за месяц",
  kpi_cancel_rate: "Отмены / неявки (30 дн.)", chart_revenue: "Выручка за 30 дней", chart_bookings: "Записи",
  upcoming: "Ближайшие", no_upcoming: "Нет предстоящих записей", top_services: "Топ услуг (30 дн.)", status_mix: "Статусы (30 дн.)",
  revenue: "Выручка",
  new_booking: "Новая запись", bookings_sub: "Все записи вашей команды", client: "Клиент", service: "Услуга",
  specialist: "Специалист", any_specialist: "Любой свободный", price: "Цена", status: "Статус", source: "Источник",
  choose_client: "Существующий клиент", new_client: "Новый клиент", client_name: "Имя клиента", pick_slot: "Свободное время",
  no_slots: "На этот день нет свободного времени", booking_created: "Запись создана", booking_updated: "Запись обновлена",
  slot_taken: "Это время уже занято", reschedule: "Перенести", mark: "Отметить", booking_details: "Запись",
  date_from: "С", date_to: "По", select_service_first: "Выберите услугу, чтобы увидеть время",
  cal_sub: "Расписание команды по специалистам", day: "День", week: "Неделя", prev: "Назад", next: "Вперёд", off_day: "Выходной",
  clients_sub: "Клиентская база и история визитов", visits: "Визиты", spent: "Потрачено", last_visit: "Последний визит",
  visit_history: "История визитов", add_client: "Добавить клиента", client_saved: "Клиент сохранён", telegram: "Telegram",
  no_history: "Визитов пока нет", cant_delete_client: "Нельзя удалить клиента с историей записей",
  services_sub: "Что клиенты могут забронировать", add_service: "Добавить услугу", category: "Категория", duration: "Длительность",
  description: "Описание", service_saved: "Услуга сохранена", service_deleted: "Услуга удалена",
  staff_sub: "Специалисты, их услуги и график работы", add_staff: "Добавить специалиста", position: "Должность",
  color: "Цвет", avatar_url: "Ссылка на фото", services_provided: "Оказывает услуги", schedule: "График на неделю",
  break: "Перерыв", working: "Работает", staff_login: "Вход для сотрудника (необязательно)", staff_login_hint: "Сотрудник сможет войти и видеть только свои записи.",
  new_password: "Пароль", staff_saved: "Специалист сохранён", staff_deleted: "Специалист удалён",
  reports_sub: "Записи, выручка и эффективность команды", export_csv: "Экспорт CSV", completed: "Завершено",
  avg_check: "Средний чек", tg_share: "Записались через Telegram", by_service: "По услугам", by_staff: "По специалистам",
  by_weekday: "Записи по дням недели", daily: "Динамика по дням", period_7: "7 дней", period_30: "30 дней", period_90: "90 дней",
  bookings_n: "Записи", new_clients: "Новые клиенты", no_shows: "Неявки",
  reminders_sub: "Просмотр демонстрационных подтверждений и записей об автоматических напоминаниях", kind: "Тип", send_at: "Отправка",
  channel: "Канал", send_now: "Отправить сейчас", sent: "Отправлено", n_pending: "Запланировано", n_skipped: "Нет Telegram", n_cancelled: "Отменено",
  k_confirmation: "Подтверждение", k_reminder_24h: "За 24 часа", k_reminder_2h: "За 2 часа", k_cancellation: "Отмена",
  reminder_sent: "Отмечено как отправленное в демо",
  bot_sub: "Изучите симуляцию диалога записи клиента в стиле Telegram", bot_persona: "Тестовый клиент",
  bot_new_chat: "Новый тестовый чат", bot_reset: "Сбросить чат", bot_placeholder: "Сообщение", bot_send: "Отправить",
  bot_chats: "Диалоги", bot_hint: "Записи отсюда появляются в демонстрационном календаре. Сообщения в Telegram не отправляются — напоминания показаны как события симулятора.",
  bot_mode: "Сценарий записи", bot_online: "бот", bot_start: "Старт", first_name: "Имя", chat_id: "ID чата",
  bot_mock: "Симулятор — настоящий Telegram Bot API можно подключить позже",
  settings_sub: "Профиль бизнеса, правила записи и напоминания", profile: "Профиль бизнеса", address: "Адрес",
  booking_rules: "Правила записи", mode_full: "Услуга → специалист → время", mode_simple: "Услуга → время (автоназначение)",
  slot_step: "Шаг слотов (мин)", min_notice: "Минимум до записи (мин)", max_days: "Запись на (дней вперёд)",
  cancel_hours: "Бесплатная отмена (часов до визита)", allow_cancel: "Клиенты могут отменять в боте",
  auto_confirm: "Автоподтверждение записей из бота", working_hours: "Часы работы", reminders: "Напоминания",
  rem_conf: "Подтверждение сразу после записи", rem_24: "За 24 часа", rem_2: "За 2 часа",
  bot_settings: "Telegram-бот", bot_language: "Язык бота", bot_welcome: "Приветствие", timezone: "Часовой пояс",
  bot_welcome_ph: "Оставьте пустым для стандартного приветствия", settings_saved: "Настройки сохранены",
  mon: "Пн", tue: "Вт", wed: "Ср", thu: "Чт", fri: "Пт", sat: "Сб", sun: "Вс",
};

const DICTS: Record<Lang, Record<DictKey, string>> = { en, ru };
export const WEEKDAYS: DictKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: DictKey) => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem("bookly_lang") as Lang) || "en");
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem("bookly_lang", l);
    setLangState(l);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const t = useCallback((k: DictKey) => DICTS[lang][k] ?? k, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useT(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useT outside I18nProvider");
  return v;
}