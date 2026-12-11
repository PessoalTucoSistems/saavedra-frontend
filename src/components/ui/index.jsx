import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X, UploadCloud, FileText, FileType2 } from "lucide-react";
import { STATUS } from "../../utils/status";
import { bytes, iniciais } from "../../utils/formato";

const cx = (...c) => c.filter(Boolean).join(" ");
export { cx };

// ---------------------------------------------------------------- marca
export const Monograma = ({ className = "size-10", claro = false }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="9" fill={claro ? "#121722" : "none"} stroke="#b8925a" strokeWidth="1.5" />
    <rect x="4.5" y="4.5" width="39" height="39" rx="6" fill="none" stroke="#b8925a" strokeOpacity="0.35" strokeWidth="0.75" />
    <text x="24" y="33" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="27" fontWeight="600" fill="#e3cb9b">S</text>
  </svg>
);

export const Logo = ({ claro = true, compacto = false }) => (
  <div className="flex items-center gap-3">
    <Monograma className="size-10 shrink-0" claro={!claro} />
    {!compacto && (
      <div className="leading-none">
        <p className={cx("titulo-serif text-[1.35rem] font-semibold tracking-[0.14em]", claro ? "text-papel-100" : "text-tinta-900")}>SAAVEDRA</p>
        <p className={cx("mt-1 text-[0.6rem] font-medium tracking-[0.42em]", claro ? "text-bronze-400" : "text-bronze-600")}>ADVOGADOS</p>
      </div>
    )}
  </div>
);

// Balança da justiça em traço (ilustração do login e estados vazios).
export const Balanca = ({ className = "", animada = false }) => (
  <svg viewBox="0 0 200 200" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g style={animada ? { strokeDasharray: 600, strokeDashoffset: 600, animation: "tracar 2.6s ease-out forwards" } : undefined}>
      <path d="M100 30v140M70 170h60M82 176h36" />
      <circle cx="100" cy="26" r="5" />
    </g>
    <g style={{ transformOrigin: "100px 48px", animation: animada ? "balancar 6s ease-in-out 2.4s infinite" : undefined }}>
      <path d="M40 48h120" style={animada ? { strokeDasharray: 200, strokeDashoffset: 200, animation: "tracar 1.4s ease-out .6s forwards" } : undefined} />
      <g style={animada ? { strokeDasharray: 300, strokeDashoffset: 300, animation: "tracar 2s ease-out 1.2s forwards" } : undefined}>
        <path d="M48 48l-20 52M48 48l20 52M24 100c0 12 48 12 48 0z" />
        <path d="M152 48l-20 52M152 48l20 52M128 100c0 12 48 12 48 0z" />
      </g>
    </g>
  </svg>
);

// ---------------------------------------------------------------- botões
const VARIANTES = {
  primario: "bg-tinta-900 text-papel-50 hover:bg-tinta-800 shadow-sm",
  ouro: "bg-bronze-500 text-white hover:bg-bronze-600 shadow-ouro",
  secundario: "bg-white text-tinta-800 ring-1 ring-tinta-200 hover:ring-tinta-300 hover:bg-papel-50",
  fantasma: "text-tinta-600 hover:bg-tinta-900/5 hover:text-tinta-900",
  perigo: "bg-bordo-500 text-white hover:bg-bordo-600",
  claro: "bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15",
};
const TAMANHOS = { sm: "h-8 px-3 text-xs gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-12 px-6 text-sm gap-2.5" };

export const Botao = forwardRef(({ variante = "primario", tamanho = "md", carregando, icone: Icone, className, children, disabled, ...props }, ref) => (
  <button
    ref={ref}
    disabled={disabled || carregando}
    className={cx(
      "inline-flex select-none items-center justify-center rounded-lg font-medium transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
      VARIANTES[variante],
      TAMANHOS[tamanho],
      className,
    )}
    {...props}
  >
    {carregando ? <Loader2 className="size-4 animate-spin" /> : Icone ? <Icone className="size-4" /> : null}
    {children}
  </button>
));

export const BotaoIcone = ({ icone: Icone, rotulo, className, ...props }) => (
  <button aria-label={rotulo} title={rotulo} className={cx("inline-flex size-9 items-center justify-center rounded-lg text-tinta-500 transition hover:bg-tinta-900/5 hover:text-tinta-900", className)} {...props}>
    <Icone className="size-[1.1rem]" />
  </button>
);

// ---------------------------------------------------------------- formulários
const baseCampo =
  "w-full rounded-lg border-0 bg-white px-3.5 text-sm text-tinta-900 ring-1 ring-tinta-200 transition placeholder:text-tinta-300 focus:ring-2 focus:ring-bronze-400 focus:outline-none disabled:bg-papel-100 disabled:text-tinta-400";

export const Rotulo = ({ children, obrigatorio, htmlFor, ajuda }) => (
  <label htmlFor={htmlFor} className="mb-1.5 block">
    <span className="text-[0.8rem] font-medium text-tinta-700">
      {children}
      {obrigatorio && <span className="ml-0.5 text-bordo-500">*</span>}
    </span>
    {ajuda && <span className="mt-0.5 block text-xs text-tinta-400">{ajuda}</span>}
  </label>
);

export const Campo = forwardRef(({ rotulo, obrigatorio, ajuda, erro, className, icone: Icone, ...props }, ref) => {
  const id = useId();
  return (
    <div className={className}>
      {rotulo && <Rotulo htmlFor={id} obrigatorio={obrigatorio} ajuda={ajuda}>{rotulo}</Rotulo>}
      <div className="relative">
        {Icone && <Icone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-tinta-300" />}
        <input ref={ref} id={id} className={cx(baseCampo, "h-11", Icone && "pl-9", erro && "ring-bordo-500")} {...props} />
      </div>
      {erro && <p className="mt-1 text-xs text-bordo-500">{erro}</p>}
    </div>
  );
});

export const AreaTexto = forwardRef(({ rotulo, obrigatorio, ajuda, className, ...props }, ref) => {
  const id = useId();
  return (
    <div className={className}>
      {rotulo && <Rotulo htmlFor={id} obrigatorio={obrigatorio} ajuda={ajuda}>{rotulo}</Rotulo>}
      <textarea ref={ref} id={id} className={cx(baseCampo, "min-h-24 resize-y py-2.5 leading-relaxed")} {...props} />
    </div>
  );
});

export const Selecao = ({ rotulo, obrigatorio, ajuda, className, children, ...props }) => {
  const id = useId();
  return (
    <div className={className}>
      {rotulo && <Rotulo htmlFor={id} obrigatorio={obrigatorio} ajuda={ajuda}>{rotulo}</Rotulo>}
      <select id={id} className={cx(baseCampo, "h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22 fill=%22%237d8698%22><path d=%22M5.5 7.5 10 12l4.5-4.5%22 stroke=%22%237d8698%22 stroke-width=%221.5%22 fill=%22none%22/></svg>')] bg-[length:1.1rem] bg-[right_0.75rem_center] bg-no-repeat pr-9")} {...props}>
        {children}
      </select>
    </div>
  );
};

export const Interruptor = ({ ligado, aoMudar, rotulo, descricao, disabled }) => (
  <label className={cx("flex cursor-pointer items-start gap-3", disabled && "cursor-not-allowed opacity-60")}>
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      disabled={disabled}
      onClick={() => aoMudar(!ligado)}
      className={cx("relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors", ligado ? "bg-bronze-500" : "bg-tinta-200")}
    >
      <span className={cx("absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform", ligado && "translate-x-4")} />
    </button>
    {(rotulo || descricao) && (
      <span>
        <span className="block text-sm font-medium text-tinta-800">{rotulo}</span>
        {descricao && <span className="block text-xs text-tinta-400">{descricao}</span>}
      </span>
    )}
  </label>
);

// ---------------------------------------------------------------- status
export const StatusSelo = ({ status, className }) => {
  const s = STATUS[status] || STATUS.RECEBIDO;
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ring-1 ring-inset", s.cor, className)}>
      <span className={cx("size-1.5 rounded-full", s.ponto)} />
      {s.rotulo}
    </span>
  );
};

export const Urgente = () => (
  <span className="inline-flex items-center rounded-full bg-bordo-500 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wider text-white uppercase">Urgente</span>
);

export const Avatar = ({ nome, papel, tamanho = "size-9" }) => (
  <span
    className={cx(
      "inline-flex shrink-0 items-center justify-center rounded-full text-[0.7rem] font-semibold tracking-wide",
      tamanho,
      papel === "INTEGRANTE" ? "bg-papel-200 text-tinta-700" : "bg-tinta-900 text-bronze-300 ring-1 ring-bronze-500/40",
    )}
  >
    {iniciais(nome)}
  </span>
);

// ---------------------------------------------------------------- estados
export const Esqueleto = ({ className }) => <div className={cx("esqueleto", className)} />;

export const Vazio = ({ icone: Icone, titulo, texto, acao }) => (
  <div className="flex animate-surgir flex-col items-center px-6 py-14 text-center">
    <div className="relative mb-5">
      <div className="absolute inset-0 scale-150 rounded-full bg-bronze-200/30 blur-2xl" />
      <div className="relative flex size-16 items-center justify-center rounded-2xl bg-white shadow-card">
        <Icone className="size-7 text-bronze-500" strokeWidth={1.5} />
      </div>
    </div>
    <h3 className="titulo-serif text-2xl font-semibold text-tinta-900">{titulo}</h3>
    {texto && <p className="mt-1.5 max-w-sm text-sm text-tinta-500">{texto}</p>}
    {acao && <div className="mt-6">{acao}</div>}
  </div>
);

export const ErroCarregar = ({ erro, tentar }) => (
  <div className="cartao p-8 text-center">
    <p className="text-sm text-bordo-600">{erro?.message || "Não foi possível carregar."}</p>
    {tentar && <Botao variante="secundario" tamanho="sm" className="mt-4" onClick={tentar}>Tentar de novo</Botao>}
  </div>
);

export const BarraProgresso = ({ valor }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-papel-200">
    <div className="h-full rounded-full bg-gradient-to-r from-bronze-400 to-bronze-600 transition-[width] duration-300" style={{ width: `${valor}%` }} />
  </div>
);

// ---------------------------------------------------------------- modal
export const Modal = ({ aberto, aoFechar, titulo, subtitulo, children, rodape, largura = "max-w-lg" }) => {
  const painel = useRef(null);
  useEffect(() => {
    if (!aberto) return undefined;
    const tecla = (e) => e.key === "Escape" && aoFechar?.();
    document.addEventListener("keydown", tecla);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => painel.current?.querySelector("input,textarea,select")?.focus(), 60);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = anterior;
    };
  }, [aberto, aoFechar]);
  if (!aberto) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-aparecer bg-tinta-950/50 backdrop-blur-[3px]" onClick={aoFechar} />
      <div ref={painel} className={cx("relative flex max-h-[92vh] w-full animate-surgir flex-col overflow-hidden rounded-t-2xl bg-papel-50 shadow-elevado sm:rounded-2xl", largura)}>
        <div className="flex items-start justify-between gap-4 border-b border-papel-200 px-6 pt-5 pb-4">
          <div>
            <h2 className="titulo-serif text-2xl font-semibold text-tinta-900">{titulo}</h2>
            {subtitulo && <p className="mt-0.5 text-sm text-tinta-500">{subtitulo}</p>}
          </div>
          <BotaoIcone icone={X} rotulo="Fechar" onClick={aoFechar} className="-mr-2" />
        </div>
        <div className="rolagem-fina flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {rodape && <div className="flex flex-col-reverse gap-2 border-t border-papel-200 bg-white/60 px-6 py-4 sm:flex-row sm:justify-end">{rodape}</div>}
      </div>
    </div>,
    document.body,
  );
};

// ---------------------------------------------------------------- arquivos
export const IconeArquivo = ({ nome = "", className = "size-10" }) => {
  const pdf = nome.toLowerCase().endsWith(".pdf");
  const Icone = pdf ? FileType2 : FileText;
  return (
    <span className={cx("inline-flex shrink-0 items-center justify-center rounded-lg", pdf ? "bg-bordo-50 text-bordo-500" : "bg-sky-50 text-sky-700", className)}>
      <Icone className="size-1/2" strokeWidth={1.6} />
    </span>
  );
};

export const SoltarArquivo = ({ arquivo, aoEscolher, aceitar = ".docx,.doc", rotulo = "Arraste a minuta em Word aqui", detalhe = "ou clique para escolher · .docx até 20 MB" }) => {
  const entrada = useRef(null);
  const [sobre, setSobre] = useState(false);
  const soltar = (e) => {
    e.preventDefault();
    setSobre(false);
    const f = e.dataTransfer.files?.[0];
    if (f) aoEscolher(f);
  };
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
      onDragLeave={() => setSobre(false)}
      onDrop={soltar}
      onClick={() => entrada.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && entrada.current?.click()}
      role="button"
      tabIndex={0}
      className={cx(
        "group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed px-6 py-9 text-center transition-all duration-300",
        sobre ? "scale-[1.01] border-bronze-500 bg-bronze-100/60" : arquivo ? "border-salvia-500/40 bg-salvia-50/60" : "border-papel-300 bg-white hover:border-bronze-400 hover:bg-papel-50",
      )}
    >
      <input ref={entrada} type="file" accept={aceitar} className="hidden" onChange={(e) => e.target.files?.[0] && aoEscolher(e.target.files[0])} />
      {arquivo ? (
        <div className="flex animate-aparecer items-center gap-4 text-left">
          <IconeArquivo nome={arquivo.name} className="size-12" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-tinta-900">{arquivo.name}</p>
            <p className="text-xs text-tinta-500">{bytes(arquivo.size)} · clique para trocar</p>
          </div>
        </div>
      ) : (
        <>
          <div className={cx("mb-3 flex size-14 items-center justify-center rounded-2xl bg-papel-100 text-bronze-500 transition-transform duration-300", sobre ? "-translate-y-1 scale-110" : "group-hover:-translate-y-1")}>
            <UploadCloud className="size-7" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-medium text-tinta-800">{rotulo}</p>
          <p className="mt-1 text-xs text-tinta-400">{detalhe}</p>
        </>
      )}
    </div>
  );
};

// Pasta ilustrada (a tampa abre no hover do .group pai).
export const PastaIcone = ({ className = "size-14", tom = "bronze" }) => {
  const cores = tom === "tinta" ? { fundo: "#2e3647", tampa: "#424b5e", folha: "#f7f4ed" } : { fundo: "#b8925a", tampa: "#cfae72", folha: "#fdfcf9" };
  return (
    <svg viewBox="0 0 64 52" className={cx("pasta-icone overflow-visible", className)} aria-hidden="true">
      <path d="M4 8a4 4 0 0 1 4-4h14l5 5h29a4 4 0 0 1 4 4v31a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill={cores.fundo} />
      <rect className="folha" x="10" y="12" width="44" height="30" rx="2" fill={cores.folha} />
      <path className="folha" d="M16 19h24M16 24h32M16 29h20" stroke="#e0d6c2" strokeWidth="2" strokeLinecap="round" />
      <path className="tampa" d="M4 18a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill={cores.tampa} />
    </svg>
  );
};

export const Abas = ({ abas, ativa, aoMudar }) => (
  <div className="rolagem-fina -mx-1 flex gap-1 overflow-x-auto px-1 pb-px">
    {abas.map((a) => (
      <button
        key={a.id}
        onClick={() => aoMudar(a.id)}
        className={cx(
          "relative flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
          ativa === a.id ? "bg-white text-tinta-900 shadow-card" : "text-tinta-500 hover:bg-white/60 hover:text-tinta-800",
        )}
      >
        {a.icone && <a.icone className={cx("size-4", ativa === a.id ? "text-bronze-500" : "")} />}
        {a.rotulo}
        {a.contador > 0 && <span className="rounded-full bg-papel-200 px-1.5 text-[0.65rem] text-tinta-600">{a.contador}</span>}
      </button>
    ))}
  </div>
);

export const Cabecalho = ({ sobretitulo, titulo, descricao, acoes, children }) => (
  <div className="mb-7 flex animate-surgir flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      {sobretitulo && <p className="mb-1 text-[0.7rem] font-semibold tracking-[0.25em] text-bronze-600 uppercase">{sobretitulo}</p>}
      <h1 className="titulo-serif text-[2.1rem] leading-tight font-semibold text-tinta-900 md:text-[2.5rem]">{titulo}</h1>
      {descricao && <p className="mt-1 max-w-2xl text-sm text-tinta-500">{descricao}</p>}
      {children}
    </div>
    {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
  </div>
);
