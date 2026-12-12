import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  BookOpen,
  FileText,
  History,
  Home,
  Info,
  Menu,
  Moon,
  NotebookPen,
  Sun,
  UserRound,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import heroWorkstation from "@/assets/hero-workstation.jpg";
import {
  EVENTO_DADOS_ALTERADOS,
  EVENTO_ERRO_ARMAZENAMENTO,
  STORAGE_KEYS,
  ler,
  salvar,
} from "@/lib/storage";
import logoAsset from "@/assets/pc-logo.png";
import { Button } from "@/components/ui/button";
import { BotaoConta, FaixaDadosAntigos, FaixaSemConexao, FaixaSemConta } from "@/components/Conta";

type Theme = "light" | "dark";

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  showToast: (icon: string, msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProviders");
  return ctx;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [toast, setToast] = useState<{ icon: string; msg: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const aplicar = () => {
      const saved = ler(STORAGE_KEYS.theme);
      const initial: Theme =
        saved === "dark" || saved === "light"
          ? saved
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
      setThemeState(initial);
      document.documentElement.setAttribute("data-theme", initial);
    };
    aplicar();
    // Tema pode mudar em outra aba
    window.addEventListener(EVENTO_DADOS_ALTERADOS, aplicar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, aplicar);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      salvar(STORAGE_KEYS.theme, next);
      return next;
    });
  }, []);

  const showToast = useCallback((icon: string, msg: string) => {
    setToast({ icon, msg });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // Armazenamento cheio ou bloqueado: avisa uma vez por minuto, sem travar o site
  useEffect(() => {
    let ultimo = 0;
    const onErro = (e: Event) => {
      if (Date.now() - ultimo < 60_000) return;
      ultimo = Date.now();
      showToast("⚠️", (e as CustomEvent<string>).detail);
    };
    window.addEventListener(EVENTO_ERRO_ARMAZENAMENTO, onErro);
    return () => window.removeEventListener(EVENTO_ERRO_ARMAZENAMENTO, onErro);
  }, [showToast]);

  return (
    <AppContext.Provider value={{ theme, toggleTheme, showToast }}>
      {children}
      {toast && (
        <div className="pc-toast" role="status" aria-live="polite">
          {toast.icon === "⚠️" || toast.icon === "❌" ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--green)]" />
          )}
          <span className="msg">{toast.msg}</span>
        </div>
      )}
    </AppContext.Provider>
  );
}

const NAV_ITEMS = [
  { to: "/" as const, Icon: Home, label: "Início" },
  { to: "/detalhes" as const, Icon: FileText, label: "Detalhes" },
  { to: "/historico" as const, Icon: History, label: "Histórico" },
  { to: "/notas" as const, Icon: NotebookPen, label: "Notas" },
  { to: "/conta" as const, Icon: UserRound, label: "Conta" },
  // Ajuda e informações institucionais no fim: Sobre, depois FAQ (o último)
  { to: "/sobre" as const, Icon: Info, label: "Sobre" },
  { to: "/faq" as const, Icon: BookOpen, label: "FAQ" },
];

interface PageBannerProps {
  eyebrow?: string;
  title: string;
  description: string;
  badges?: { icon: ReactNode; label: string }[];
}

export function PageBanner({ eyebrow, title, description, badges }: PageBannerProps) {
  return (
    <section className="welcome-banner">
      <img
        src={heroWorkstation}
        alt=""
        width={1600}
        height={768}
        className="welcome-banner-photo"
        aria-hidden="true"
      />
      <div className="welcome-banner-scrim" aria-hidden="true" />
      {eyebrow && <div className="welcome-banner-eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      <p>{description}</p>
      {badges && badges.length > 0 && (
        <div className="badge-group">
          {badges.map((b) => (
            <span key={b.label} className="badge">
              {b.icon}
              <span>{b.label}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

interface AppShellProps {
  children: ReactNode;
  narrow?: boolean;
  withFooter?: boolean;
}

export function AppShell({ children, narrow = false, withFooter = false }: AppShellProps) {
  const { theme, toggleTheme } = useApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const containerClasses = [
    "pc-container",
    narrow ? "pc-container--narrow" : "",
    withFooter ? "pc-container--with-footer" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClasses}>
      <header className="topbar">
        <Link to="/" className="logo">
          <span className="logo-mark" aria-hidden="true">
            <img src={logoAsset} alt="" width={42} height={42} />
          </span>
          PC<span>Orçamento</span>
          <small>v1.0</small>
        </Link>

        <nav className="desktop-nav" aria-label="Navegação principal">
          {/* a Conta fica no botão ao lado; no menu do celular ela aparece na lista */}
          {NAV_ITEMS.filter((i) => i.to !== "/conta").map(({ to, Icon, label }) => (
            <Link key={to} to={to} className={pathname === to ? "active" : ""}>
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="topbar-actions">
          <BotaoConta />
          <Button
            variant="ghost"
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label="Alternar tema"
          >
            <span className="theme-icon">
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </span>
            <span className="theme-label">{theme === "dark" ? "Claro" : "Escuro"}</span>
          </Button>
          <div className="nav-dropdown" ref={dropdownRef}>
            <Button
              variant="ghost"
              type="button"
              className="nav-dropdown-btn"
              aria-label="Menu"
              title="Menu"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((o) => !o);
              }}
              aria-expanded={menuOpen}
            >
              <Menu className="h-3.5 w-3.5" />
              <span>Menu</span>
              <ChevronDown className={`arrow h-3.5 w-3.5 ${menuOpen ? "open" : ""}`} />
            </Button>
            <nav className={`nav-menu ${menuOpen ? "open" : ""}`} aria-label="Navegação mobile">
              {NAV_ITEMS.map(({ to, Icon, label }) => {
                const isActive = pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    className={isActive ? "active" : ""}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>
      <FaixaDadosAntigos />
      <FaixaSemConexao />
      <FaixaSemConta />
      {children}
    </div>
  );
}
