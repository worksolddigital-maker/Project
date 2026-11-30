import { useEffect, useState, type ReactNode } from "react";
import Template from "@/app/(app)/template";
import { AppShell } from "@/components/layout/app-shell";
import { LogoMark } from "@/components/layout/logo";
import { Providers } from "@/components/providers";
import { LoginForm, RegisterForm } from "@/features/auth/auth-forms";
import { AcademyView } from "@/features/academy/academy-view";
import { BankrollView } from "@/features/bankroll/bankroll-view";
import { CalendarView } from "@/features/calendar/calendar-view";
import { DashboardView } from "@/features/dashboard/dashboard-view";
import { GoalsView } from "@/features/goals/goals-view";
import { JournalView } from "@/features/journal/journal-view";
import { ChannelsView } from "@/features/learning/channels-view";
import { CourseView } from "@/features/learning/course-view";
import { SheetView } from "@/features/learning/sheet-view";
import { MarketView } from "@/features/market/market-view";
import { MonitoringView } from "@/features/monitoring/monitoring-view";
import { ReportsView } from "@/features/reports/reports-view";
import { RiskView } from "@/features/risk/risk-view";
import { SecurityView } from "@/features/security/security-view";
import { SettingsView } from "@/features/settings/settings-view";
import { StatsView } from "@/features/stats/stats-view";
import { OperationsView } from "@/features/trades/operations-view";
import { getState, getStorageIssue, initStore } from "./backend/store";
import { DemoNotices } from "./demo-notices";
import { navigate, useRoute } from "./router";

const SCREENS: Record<string, () => ReactNode> = {
  dashboard: () => <DashboardView />,
  monitoramento: () => <MonitoringView />,
  mercado: () => <MarketView />,
  operacoes: () => <OperationsView />,
  banca: () => <BankrollView />,
  risco: () => <RiskView />,
  estatisticas: () => <StatsView />,
  calendario: () => <CalendarView />,
  diario: () => <JournalView />,
  metas: () => <GoalsView />,
  relatorios: () => <ReportsView />,
  academia: () => <AcademyView />,
  curso: () => <CourseView />,
  canais: () => <ChannelsView />,
  planilha: () => <SheetView />,
  seguranca: () => <SecurityView />,
  configuracoes: () => <SettingsView />,
};

function Boot() {
  // After a few seconds, say what is being waited for (slow phones, slow viewer).
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSlow(true), 4000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="relative z-10 grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-4 text-center">
        <LogoMark className="size-11" />
        <p className="text-sm text-muted">Carregando seus dados…</p>
        {slow && <p className="max-w-xs text-xs text-subtle">Buscando sua conta salva. Isso pode levar alguns segundos no celular.</p>}
      </div>
    </div>
  );
}

/** The account store answered but could not be read: starting empty would look like the account vanished. */
function Blocked() {
  return (
    <div className="relative z-10 grid min-h-dvh place-items-center px-4">
      <div className="glass max-w-sm rounded-2xl p-6 text-center" data-testid="storage-blocked">
        <LogoMark className="mx-auto size-10" />
        <p className="mt-4 text-base font-semibold text-fg">Não foi possível carregar sua conta agora</p>
        <p className="mt-2 text-sm text-muted">Seus dados continuam salvos. A conexão com o armazenamento falhou; tente de novo em instantes.</p>
        <button type="button" onClick={() => window.location.reload()} className="focus-ring mt-5 h-10 rounded-lg bg-fg px-4 text-sm font-semibold text-[#07080a]">
          Tentar de novo
        </button>
      </div>
    </div>
  );
}

/** On the sign-in screens: where this copy keeps the account, so it is not lost by surprise. */
function StorageNote() {
  const issue = getStorageIssue();
  const fromFile = window.location.protocol === "file:" || !window.claude;
  if (!issue && !fromFile) return null;
  return (
    <div
      className="no-print relative z-[60] mx-3 mt-3 rounded-xl border border-warn/30 bg-[#16130b]/95 px-4 py-3 text-xs leading-relaxed text-muted shadow-lg backdrop-blur sm:fixed sm:top-3 sm:left-1/2 sm:mx-0 sm:mt-0 sm:w-[min(560px,calc(100vw-24px))] sm:-translate-x-1/2"
      data-testid="storage-note"
    >
      {issue === "viewer-without-cloud" ? (
        <>
          <strong className="text-warn">Aqui a conta fica só neste aparelho.</strong> Este aplicativo não liberou o armazenamento da sua conta Claude. Para usar a conta salva, abra o link pelo
          navegador (claude.ai).
        </>
      ) : (
        <>
          <strong className="text-warn">Sua conta fica salva neste navegador.</strong> Abra sempre o mesmo arquivo no mesmo navegador. No iPhone, a pré-visualização do Arquivos e do WhatsApp não
          guarda nada: use o link do Claude, que salva a conta na sua conta Claude.
        </>
      )}
    </div>
  );
}

export function DemoApp() {
  const route = useRoute();
  const [loaded, setLoaded] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    void initStore().then(() => setLoaded(true));
  }, []);

  // `hardNavigate` (login, logout, account changes): switch screen with fresh caches.
  useEffect(() => {
    const onHard = (e: Event) => {
      navigate((e as CustomEvent<string>).detail);
      setGeneration((g) => g + 1);
    };
    window.addEventListener("demo:hard-navigate", onHard);
    return () => window.removeEventListener("demo:hard-navigate", onHard);
  }, []);

  const signedIn = loaded && getState().accounts.some((a) => a.id === getState().session);
  const isPublic = route === "login" || route === "cadastro";

  // Same guard as the server proxy: protected screens need a session.
  useEffect(() => {
    if (!loaded) return;
    if (!signedIn && !isPublic) navigate(getState().accounts.length ? "/login" : "/cadastro");
    else if (signedIn && (isPublic || !route)) navigate("/dashboard");
  }, [loaded, signedIn, isPublic, route]);

  if (!loaded) return <Boot />;
  if (getStorageIssue() === "blocked") return <Blocked />;

  let content: ReactNode;
  if (!signedIn)
    content = (
      <>
        <StorageNote />
        {route === "login" ? <LoginForm /> : <RegisterForm />}
      </>
    );
  else if (isPublic || !SCREENS[route]) content = <Boot />;
  else
    content = (
      <AppShell>
        <Template key={route}>{SCREENS[route]()}</Template>
      </AppShell>
    );

  return (
    <Providers key={generation}>
      {content}
      <DemoNotices />
    </Providers>
  );
}
