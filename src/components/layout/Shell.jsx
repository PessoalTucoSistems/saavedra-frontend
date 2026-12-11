import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { LayoutDashboard, FolderOpen, FilePlus2, Users, SlidersHorizontal, UserCircle2, LogOut, Bell, Menu, X, Search, CheckCheck, BellRing, FileSignature, MessageSquare, Inbox, RefreshCw } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useNotificacoes } from "../../hooks/useNotificacoes";
import { useCarregandoGlobal } from "../../hooks/useApi";
import { Logo, Avatar, cx } from "../ui";
import { PAPEL } from "../../utils/status";
import { relativo } from "../../utils/formato";

const menu = (escritorio, admin) => [
  { para: "/", rotulo: "Painel", icone: LayoutDashboard, fim: true },
  { para: "/contratos", rotulo: "Contratos", icone: FolderOpen },
  { para: "/novo", rotulo: escritorio ? "Novo contrato" : "Enviar minuta", icone: FilePlus2 },
  ...(escritorio
    ? [
        { secao: "Escritório" },
        { para: "/equipe", rotulo: admin ? "Usuários e acessos" : "Usuários", icone: Users },
        { para: "/formulario", rotulo: "Formulário de envio", icone: SlidersHorizontal },
      ]
    : []),
];

const Navegacao = ({ aoNavegar }) => {
  const { usuario, ehEscritorio, ehAdmin, sair } = useAuth();
  return (
    <div className="textura-linhas flex h-full flex-col bg-tinta-900 text-tinta-200">
      <div className="px-6 pt-7 pb-6">
        <Link to="/" onClick={aoNavegar}><Logo /></Link>
      </div>
      <div className="filete mx-6 opacity-40" />
      <nav className="rolagem-escura flex-1 space-y-0.5 overflow-y-auto px-3 py-5">
        {menu(ehEscritorio, ehAdmin).map((item) =>
          item.secao ? (
            <p key={item.secao} className="px-3 pt-6 pb-2 text-[0.62rem] font-semibold tracking-[0.28em] text-tinta-500 uppercase">{item.secao}</p>
          ) : (
            <NavLink
              key={item.para}
              to={item.para}
              end={item.fim}
              onClick={aoNavegar}
              className={({ isActive }) =>
                cx(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all duration-200",
                  isActive ? "bg-white/[0.07] text-white" : "text-tinta-300 hover:bg-white/[0.04] hover:text-white",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cx("absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-bronze-400 transition-all duration-300", isActive ? "opacity-100" : "scale-y-0 opacity-0")} />
                  <item.icone className={cx("size-[1.1rem] transition-colors", isActive ? "text-bronze-400" : "text-tinta-400 group-hover:text-bronze-300")} strokeWidth={1.7} />
                  {item.rotulo}
                </>
              )}
            </NavLink>
          ),
        )}
      </nav>
      <div className="border-t border-white/5 p-3">
        <NavLink to="/conta" onClick={aoNavegar} className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-white/[0.04]">
          <Avatar nome={usuario.nome} papel={usuario.papel} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{usuario.nome}</p>
            <p className="truncate text-xs text-tinta-400">{usuario.cargo || PAPEL[usuario.papel]}</p>
          </div>
          <UserCircle2 className="size-4 text-tinta-500" />
        </NavLink>
        <button onClick={() => sair()} className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-tinta-400 transition hover:bg-white/[0.04] hover:text-white">
          <LogOut className="size-4" /> Sair
        </button>
      </div>
    </div>
  );
};

const ICONE_AVISO = { NOVO_CONTRATO: Inbox, FINAL: FileSignature, MENSAGEM: MessageSquare, VERSAO: RefreshCw, STATUS: BellRing };

const Sino = () => {
  const { naoLidas, itens, novidade, marcarLida, marcarTodas } = useNotificacoes(true);
  const [aberto, setAberto] = useState(false);
  const [balancar, setBalancar] = useState(false);
  const [permissao, setPermissao] = useState(() => ("Notification" in window ? Notification.permission : "denied"));
  const caixa = useRef(null);
  const navegar = useNavigate();
  const toast = useToast();

  useEffect(() => {
    if (!novidade) return undefined;
    setBalancar(true);
    const primeira = itens.find((n) => !n.lidaEm);
    if (primeira) toast.info(primeira.titulo, primeira.texto);
    const t = setTimeout(() => setBalancar(false), 950);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novidade]);

  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false);
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  const abrir = (n) => {
    marcarLida(n.id);
    setAberto(false);
    if (n.contratoId) navegar(`/contratos/${n.contratoId}`);
  };

  return (
    <div className="relative" ref={caixa}>
      <button onClick={() => setAberto((a) => !a)} className="relative flex size-10 items-center justify-center rounded-xl text-tinta-600 transition hover:bg-white hover:shadow-card" aria-label="Avisos">
        <Bell className={cx("size-5 origin-top", balancar && "animate-sino")} strokeWidth={1.7} />
        {naoLidas > 0 && (
          <span className="absolute top-1.5 right-1.5 flex min-w-4 animate-pulso items-center justify-center rounded-full bg-bronze-500 px-1 text-[0.6rem] leading-4 font-semibold text-white">{naoLidas > 9 ? "9+" : naoLidas}</span>
        )}
      </button>
      {aberto && (
        <div className="fixed inset-x-3 top-16 z-50 animate-aparecer overflow-hidden rounded-2xl bg-white shadow-elevado ring-1 ring-tinta-900/5 sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96">
          <div className="flex items-center justify-between border-b border-papel-200 px-4 py-3">
            <p className="titulo-serif text-lg font-semibold">Avisos</p>
            {naoLidas > 0 && (
              <button onClick={marcarTodas} className="flex items-center gap-1 text-xs text-bronze-600 hover:text-bronze-700">
                <CheckCheck className="size-3.5" /> Marcar todos como lidos
              </button>
            )}
          </div>
          {permissao === "default" && (
            <button onClick={() => Notification.requestPermission().then(setPermissao)} className="flex w-full items-center gap-3 bg-bronze-100/60 px-4 py-2.5 text-left text-xs text-bronze-700 hover:bg-bronze-100">
              <BellRing className="size-4 shrink-0" /> Ativar alertas na área de trabalho para saber na hora quando algo chegar.
            </button>
          )}
          <div className="rolagem-fina max-h-[60vh] overflow-y-auto">
            {itens.length === 0 && <p className="px-4 py-10 text-center text-sm text-tinta-400">Nenhum aviso por aqui.</p>}
            {itens.map((n) => {
              const Icone = ICONE_AVISO[n.tipo] || Bell;
              return (
                <button key={n.id} onClick={() => abrir(n)} className={cx("flex w-full gap-3 border-b border-papel-100 px-4 py-3 text-left transition hover:bg-papel-50", !n.lidaEm && "bg-bronze-100/25")}>
                  <span className={cx("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", n.tipo === "FINAL" ? "bg-salvia-50 text-salvia-600" : n.tipo === "NOVO_CONTRATO" ? "bg-bronze-100 text-bronze-600" : "bg-papel-100 text-tinta-500")}>
                    <Icone className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block text-sm leading-snug", n.lidaEm ? "text-tinta-600" : "font-medium text-tinta-900")}>{n.titulo}</span>
                    {n.texto && <span className="mt-0.5 line-clamp-2 block text-xs text-tinta-400">{n.texto}</span>}
                    <span className="mt-1 block text-[0.68rem] text-tinta-400">{relativo(n.createdAt)}</span>
                  </span>
                  {!n.lidaEm && <span className="mt-2 size-2 shrink-0 rounded-full bg-bronze-500" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const BarraTopo = ({ aoAbrirMenu }) => {
  const [busca, setBusca] = useState("");
  const navegar = useNavigate();
  const carregando = useCarregandoGlobal();
  const buscar = (e) => {
    e.preventDefault();
    if (busca.trim()) navegar(`/contratos?busca=${encodeURIComponent(busca.trim())}`);
  };
  return (
    <header className="sticky top-0 z-30 border-b border-papel-200/80 bg-papel-100/85 backdrop-blur-md">
      <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden">{carregando && <div className="h-full w-1/3 animate-barra bg-bronze-500" />}</div>
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-10">
        <button onClick={aoAbrirMenu} className="flex size-10 items-center justify-center rounded-xl text-tinta-700 hover:bg-white lg:hidden" aria-label="Abrir menu">
          <Menu className="size-5" />
        </button>
        <div className="lg:hidden"><Logo claro={false} compacto /></div>
        <form onSubmit={buscar} className="relative ml-auto hidden max-w-md flex-1 sm:block lg:ml-0">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-tinta-300" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar contrato, cliente, código…"
            className="h-10 w-full rounded-xl border-0 bg-white/70 pr-3 pl-10 text-sm ring-1 ring-tinta-900/5 transition placeholder:text-tinta-300 focus:bg-white focus:ring-2 focus:ring-bronze-400 focus:outline-none"
          />
        </form>
        <div className="ml-auto flex items-center gap-1 sm:ml-0 lg:ml-auto">
          <button onClick={() => navegar("/contratos")} className="flex size-10 items-center justify-center rounded-xl text-tinta-600 hover:bg-white sm:hidden" aria-label="Buscar">
            <Search className="size-5" />
          </button>
          <Sino />
        </div>
      </div>
    </header>
  );
};

export const Shell = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const local = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [local.pathname]);

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] lg:block">
        <Navegacao />
      </aside>
      {menuAberto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-aparecer bg-tinta-950/50 backdrop-blur-sm" onClick={() => setMenuAberto(false)} />
          <div className="absolute inset-y-0 left-0 w-[82%] max-w-[18rem] animate-[surgir_300ms_ease-out] shadow-elevado">
            <Navegacao aoNavegar={() => setMenuAberto(false)} />
            <button onClick={() => setMenuAberto(false)} className="absolute top-6 -right-12 flex size-10 items-center justify-center rounded-full bg-white/10 text-white" aria-label="Fechar menu">
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}
      <div className="lg:pl-[17rem]">
        <BarraTopo aoAbrirMenu={() => setMenuAberto(true)} />
        <main key={local.pathname} className="mx-auto max-w-[88rem] px-4 pt-7 pb-24 sm:px-6 lg:px-10 lg:pt-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
