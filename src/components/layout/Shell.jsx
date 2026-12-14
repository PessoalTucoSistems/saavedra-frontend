import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { LayoutDashboard, FolderOpen, FilePlus2, Users, SlidersHorizontal, UserCircle2, LogOut, Bell, X, ChevronsLeft, Search, CheckCheck, BellRing, FileSignature, MessageSquare, Inbox, RefreshCw } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useNotificacoes } from "../../hooks/useNotificacoes";
import { useCarregandoGlobal } from "../../hooks/useApi";
import { Logo, Avatar, cx } from "../ui";
import { PAPEL } from "../../utils/status";
import { relativo } from "../../utils/formato";
import { Assistente } from "../assistente/Assistente";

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

const Navegacao = ({ aoNavegar, recolhido = false }) => {
  const { usuario, ehEscritorio, ehAdmin, sair } = useAuth();
  // Menu recolhido: o nome de cada item aparece numa dica ao passar o mouse
  // (posição fixa, para não ser cortada pela rolagem do menu).
  const [dica, setDica] = useState(null);
  useEffect(() => setDica(null), [recolhido]);
  const mostrarDica = (texto) => (e) => {
    if (!recolhido) return;
    const r = e.currentTarget.getBoundingClientRect();
    setDica({ texto, y: r.top + r.height / 2, x: r.right + 12 });
  };
  const dicaProps = (texto) => ({
    onMouseEnter: mostrarDica(texto),
    onMouseLeave: () => setDica(null),
    onFocus: mostrarDica(texto),
    onBlur: () => setDica(null),
    "aria-label": recolhido ? texto : undefined,
  });

  return (
    <div className="textura-linhas flex h-full flex-col overflow-hidden bg-tinta-900 text-tinta-200">
      <div className={cx("pt-7 pb-6 transition-[padding] duration-300", recolhido ? "px-[1.125rem]" : "px-6")}>
        <Link to="/" onClick={aoNavegar} className="block" {...dicaProps("Painel")}><Logo compacto={recolhido} /></Link>
      </div>
      <div className={cx("filete opacity-40 transition-[margin] duration-300", recolhido ? "mx-4" : "mx-6")} />
      <nav className="rolagem-escura flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto px-3 py-5">
        {menu(ehEscritorio, ehAdmin).map((item) =>
          item.secao ? (
            recolhido ? (
              <div key={item.secao} className="mx-3 mt-6 mb-3 h-px bg-white/10" />
            ) : (
              <p key={item.secao} className="px-3 pt-6 pb-2 text-[0.62rem] font-semibold tracking-[0.28em] whitespace-nowrap text-tinta-500 uppercase">{item.secao}</p>
            )
          ) : (
            <NavLink
              key={item.para}
              to={item.para}
              end={item.fim}
              onClick={aoNavegar}
              {...dicaProps(item.rotulo)}
              className={({ isActive }) =>
                cx(
                  "group relative flex items-center rounded-lg py-2.5 text-sm whitespace-nowrap transition-all duration-200",
                  recolhido ? "justify-center px-0" : "gap-3 px-3",
                  isActive ? "bg-white/[0.07] text-white" : "text-tinta-300 hover:bg-white/[0.04] hover:text-white",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cx("absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-bronze-400 transition-all duration-300", isActive ? "opacity-100" : "scale-y-0 opacity-0")} />
                  <item.icone className={cx("size-[1.1rem] shrink-0 transition-colors", isActive ? "text-bronze-400" : "text-tinta-400 group-hover:text-bronze-300")} strokeWidth={1.7} />
                  {!recolhido && <span className="animate-aparecer truncate">{item.rotulo}</span>}
                </>
              )}
            </NavLink>
          ),
        )}
      </nav>
      <div className="border-t border-white/5 p-3">
        <NavLink to="/conta" onClick={aoNavegar} {...dicaProps("Minha conta")} className={cx("flex items-center rounded-lg py-2.5 transition hover:bg-white/[0.04]", recolhido ? "justify-center px-0" : "gap-3 px-3")}>
          <Avatar nome={usuario.nome} papel={usuario.papel} />
          {!recolhido && (
            <>
              <div className="min-w-0 flex-1 animate-aparecer">
                <p className="truncate text-sm font-medium text-white">{usuario.nome}</p>
                <p className="truncate text-xs text-tinta-400">{usuario.cargo || PAPEL[usuario.papel]}</p>
              </div>
              <UserCircle2 className="size-4 shrink-0 text-tinta-500" />
            </>
          )}
        </NavLink>
        <button onClick={() => sair()} {...dicaProps("Sair")} className={cx("mt-1 flex w-full items-center rounded-lg py-2 text-sm whitespace-nowrap text-tinta-400 transition hover:bg-white/[0.04] hover:text-white", recolhido ? "justify-center px-0" : "gap-3 px-3")}>
          <LogOut className="size-4 shrink-0" /> {!recolhido && "Sair"}
        </button>
      </div>
      {recolhido && dica && (
        <span role="tooltip" className="pointer-events-none fixed z-[60] -translate-y-1/2 rounded-md bg-tinta-950 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-papel-100 shadow-elevado ring-1 ring-white/10" style={{ top: dica.y, left: dica.x }}>
          {dica.texto}
        </span>
      )}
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

// Três traços que viram um X quando o menu do celular está aberto.
const Hamburguer = ({ aberto }) => (
  <span className="relative block h-3.5 w-5" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className={cx(
          "absolute left-0 h-[1.6px] w-full rounded-full bg-current transition-all duration-300 ease-out",
          i === 0 && (aberto ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"),
          i === 1 && (aberto ? "top-1/2 -translate-y-1/2 scale-x-0 opacity-0" : "top-1/2 -translate-y-1/2"),
          i === 2 && (aberto ? "top-1/2 -translate-y-1/2 -rotate-45" : "top-[calc(100%-1.6px)]"),
        )}
      />
    ))}
  </span>
);

const BarraTopo = ({ aoAbrirMenu, menuAberto }) => {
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
        <button onClick={aoAbrirMenu} className="-ml-1 flex size-10 items-center justify-center rounded-xl text-tinta-700 transition hover:bg-white active:scale-95 lg:hidden" aria-label={menuAberto ? "Fechar menu" : "Abrir menu"} aria-expanded={menuAberto}>
          <Hamburguer aberto={menuAberto} />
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

const CHAVE_RECOLHIDO = "sa_menu_recolhido";
const SUAVE = "duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]";

export const Shell = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [recolhido, setRecolhido] = useState(() => localStorage.getItem(CHAVE_RECOLHIDO) === "1");
  const local = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [local.pathname]);
  useEffect(() => { localStorage.setItem(CHAVE_RECOLHIDO, recolhido ? "1" : "0"); }, [recolhido]);

  // Menu do celular: trava a rolagem da página e fecha com Esc.
  useEffect(() => {
    if (!menuAberto) return undefined;
    const fechar = (e) => e.key === "Escape" && setMenuAberto(false);
    document.addEventListener("keydown", fechar);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", fechar);
      document.body.style.overflow = "";
    };
  }, [menuAberto]);

  return (
    <div className="min-h-dvh">
      <aside className={cx("fixed inset-y-0 left-0 z-40 hidden transition-[width] lg:block", SUAVE, recolhido ? "w-[4.75rem]" : "w-[17rem]")}>
        <Navegacao recolhido={recolhido} />
        <button
          onClick={() => setRecolhido((r) => !r)}
          className="absolute top-[2.35rem] -right-3.5 z-10 flex size-7 items-center justify-center rounded-full bg-white text-tinta-500 shadow-card ring-1 ring-tinta-900/10 transition hover:scale-110 hover:text-bronze-600 hover:ring-bronze-400 active:scale-95"
          aria-label={recolhido ? "Expandir menu" : "Recolher menu"}
          title={recolhido ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!recolhido}
        >
          <ChevronsLeft className={cx("size-4 transition-transform duration-300", recolhido && "rotate-180")} strokeWidth={2} />
        </button>
      </aside>

      <div className={cx("fixed inset-0 z-[72] lg:hidden", !menuAberto && "pointer-events-none")} aria-hidden={!menuAberto} inert={!menuAberto ? true : undefined}>
        <div className={cx("absolute inset-0 bg-tinta-950/50 backdrop-blur-sm transition-opacity duration-300", menuAberto ? "opacity-100" : "opacity-0")} onClick={() => setMenuAberto(false)} />
        <div className={cx("absolute inset-y-0 left-0 w-[82%] max-w-[18rem] shadow-elevado transition-transform", SUAVE, menuAberto ? "translate-x-0" : "-translate-x-full")}>
          <Navegacao aoNavegar={() => setMenuAberto(false)} />
          <button onClick={() => setMenuAberto(false)} className={cx("absolute top-6 -right-12 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-opacity duration-300", menuAberto ? "opacity-100" : "opacity-0")} aria-label="Fechar menu">
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div className={cx("transition-[padding]", SUAVE, recolhido ? "lg:pl-[4.75rem]" : "lg:pl-[17rem]")}>
        <BarraTopo aoAbrirMenu={() => setMenuAberto((a) => !a)} menuAberto={menuAberto} />
        <main key={local.pathname} className="mx-auto max-w-[88rem] px-4 pt-7 pb-24 sm:px-6 lg:px-10 lg:pt-9">
          <Outlet />
        </main>
      </div>

      <Assistente />
    </div>
  );
};
