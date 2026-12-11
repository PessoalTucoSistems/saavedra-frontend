import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FolderPlus, FilePlus2, Search, MoreHorizontal, Pencil, FolderInput, Trash2, ChevronRight, FileSearch, ChevronLeft, X, Library } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { useApi, invalidarCache } from "../hooks/useApi";
import { api, qs } from "../api/cliente";
import { Botao, Campo, Selecao, Modal, Vazio, Esqueleto, PastaIcone, ErroCarregar, cx } from "../components/ui";
import { LinhaContrato } from "../components/contrato/Itens";
import { ArvorePastas, montarArvore, caminhoAte, opcoesPastas } from "../components/contrato/Pastas";
import { STATUS } from "../utils/status";

const FILTROS = [
  { id: "", rotulo: "Todos" },
  { id: "abertos", rotulo: "Em aberto" },
  ...["RECEBIDO", "EM_ANALISE", "AJUSTES", "ASSINATURA", "FINALIZADO", "CANCELADO"].map((s) => ({ id: s, rotulo: STATUS[s].rotulo })),
];

const CartaoPasta = ({ pasta, i }) => (
  <Link to={`/contratos/pasta/${pasta.id}`} style={{ "--i": i }} className="cartao escalonar group flex items-center gap-4 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevado">
    <PastaIcone className="size-12 shrink-0" tom={pasta.tipo === "INTEGRANTE" ? "tinta" : "bronze"} />
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium text-tinta-900 group-hover:text-bronze-700">{pasta.nome}</p>
      <p className="mt-0.5 text-xs text-tinta-400">
        {pasta.soma.total} contrato{pasta.soma.total === 1 ? "" : "s"}
        {pasta.filhas.length > 0 && ` · ${pasta.filhas.length} pasta${pasta.filhas.length === 1 ? "" : "s"}`}
      </p>
      {pasta.soma.total > 0 && (
        <div className="mt-2 flex h-1 overflow-hidden rounded-full bg-papel-200">
          <div className="bg-salvia-500" style={{ width: `${(pasta.soma.finalizados / pasta.soma.total) * 100}%` }} />
          <div className="bg-bronze-400" style={{ width: `${(pasta.soma.abertos / pasta.soma.total) * 100}%` }} />
        </div>
      )}
    </div>
    <ChevronRight className="size-4 shrink-0 text-tinta-300 transition-transform group-hover:translate-x-0.5" />
  </Link>
);

// ---------------------------------------------------------------- modais de pasta
const ModalPasta = ({ modo, pasta, pastaAtual, arvore, aoFechar, aoSalvar }) => {
  const { ehEscritorio } = useAuth();
  const toast = useToast();
  const [nome, setNome] = useState(modo === "renomear" ? pasta.nome : "");
  const [destino, setDestino] = useState(modo === "mover" ? String(pasta.parentId || "") : "");
  const [donoId, setDonoId] = useState("");
  const [salvando, setSalvando] = useState(false);
  const { dados: usuarios } = useApi(modo === "criar" && !pastaAtual && ehEscritorio ? "/usuarios" : null);
  const integrantesSemPasta = (usuarios || []).filter((u) => u.papel === "INTEGRANTE" && !u.pastaId);

  const salvar = async (e) => {
    e?.preventDefault();
    setSalvando(true);
    try {
      if (modo === "criar") {
        const nova = await api.post("/pastas", { nome, parentId: pastaAtual?.id || null, donoId: donoId ? Number(donoId) : null });
        toast.sucesso("Pasta criada", nova.nome);
        aoSalvar(nova);
      } else if (modo === "renomear") {
        await api.put(`/pastas/${pasta.id}`, { nome });
        toast.sucesso("Pasta renomeada");
        aoSalvar();
      } else {
        await api.put(`/pastas/${pasta.id}`, { parentId: destino ? Number(destino) : null });
        toast.sucesso("Pasta movida");
        aoSalvar();
      }
    } catch (err) {
      toast.erro("Não foi possível salvar", err.message);
      setSalvando(false);
    }
  };

  const titulos = { criar: "Nova pasta", renomear: "Renomear pasta", mover: "Mover pasta" };
  const proibidas = modo === "mover" ? new Set(opcoesPastas([arvore.porId.get(pasta.id)]).map((o) => o.id)) : new Set();

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={titulos[modo]}
      subtitulo={modo === "criar" ? (pastaAtual ? `Dentro de "${pastaAtual.nome}"` : "Na raiz de Contratos") : pasta.nome}
      rodape={
        <>
          <Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao>
          <Botao onClick={salvar} carregando={salvando} disabled={modo !== "mover" && nome.trim().length < 2}>Salvar</Botao>
        </>
      }
    >
      <form onSubmit={salvar} className="space-y-4">
        {modo !== "mover" && (
          <Campo rotulo={pastaAtual?.tipo === "INTEGRANTE" || modo === "renomear" ? "Nome da pasta (ex.: nome do cliente)" : "Nome da pasta"} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Cristina Penassi" maxLength={120} />
        )}
        {modo === "criar" && !pastaAtual && ehEscritorio && (
          <Selecao rotulo="Pasta de integrante" ajuda="Opcional: vincule a um integrante para ele enxergar tudo o que estiver dentro." value={donoId} onChange={(e) => setDonoId(e.target.value)}>
            <option value="">Pasta do escritório (sem integrante)</option>
            {integrantesSemPasta.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </Selecao>
        )}
        {modo === "mover" && (
          <Selecao rotulo="Mover para" value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Contratos (raiz)</option>
            {opcoesPastas(arvore.raizes).filter((o) => !proibidas.has(o.id)).map((o) => (
              <option key={o.id} value={o.id}>{"  ".repeat(o.nivel * 2)}{o.nome}</option>
            ))}
          </Selecao>
        )}
      </form>
    </Modal>
  );
};

const MenuPasta = ({ aoEscolher, podeExcluir, podeMover }) => {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!aberto) return undefined;
    const fechar = () => setAberto(false);
    setTimeout(() => document.addEventListener("click", fechar, { once: true }));
    return () => document.removeEventListener("click", fechar);
  }, [aberto]);
  const itens = [
    { id: "renomear", rotulo: "Renomear", icone: Pencil },
    ...(podeMover ? [{ id: "mover", rotulo: "Mover", icone: FolderInput }] : []),
    ...(podeExcluir ? [{ id: "excluir", rotulo: "Excluir", icone: Trash2, perigo: true }] : []),
  ];
  return (
    <div className="relative">
      <Botao variante="secundario" icone={MoreHorizontal} onClick={() => setAberto((a) => !a)} aria-label="Ações da pasta" />
      {aberto && (
        <div className="absolute right-0 z-20 mt-2 w-44 animate-aparecer overflow-hidden rounded-xl bg-white py-1 shadow-elevado ring-1 ring-tinta-900/5">
          {itens.map((i) => (
            <button key={i.id} onClick={() => aoEscolher(i.id)} className={cx("flex w-full items-center gap-2.5 px-3.5 py-2 text-sm transition hover:bg-papel-50", i.perigo ? "text-bordo-500" : "text-tinta-700")}>
              <i.icone className="size-4" /> {i.rotulo}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- página
export default function Contratos() {
  const { pastaId } = useParams();
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const toast = useToast();
  const { usuario, ehEscritorio } = useAuth();
  const [modal, setModal] = useState(null);
  const [busca, setBusca] = useState(params.get("busca") || "");

  const filtro = params.get("status") || params.get("situacao") || "";
  const pagina = Number(params.get("pagina") || 1);
  const novos = params.get("novos") === "true";
  const urgentes = params.get("prioridade") === "URGENTE";

  const { dados: listaPastas, recarregar: recarregarPastas } = useApi("/pastas", { frescorMs: 5000 });
  const arvore = useMemo(() => montarArvore(listaPastas || []), [listaPastas]);
  const atual = pastaId ? arvore.porId.get(Number(pastaId)) : null;
  const caminho = pastaId ? caminhoAte(arvore.porId, pastaId) : [];

  const consulta = qs({
    pastaId,
    busca: params.get("busca"),
    status: STATUS[filtro] ? filtro : undefined,
    situacao: filtro === "abertos" ? "abertos" : undefined,
    novos: novos ? "true" : undefined,
    prioridade: urgentes ? "URGENTE" : undefined,
    pagina,
  });
  const { dados, erro, carregando, recarregar } = useApi(`/contratos${consulta}`, { manterAnterior: true });

  useEffect(() => {
    const t = setTimeout(() => {
      const atualBusca = params.get("busca") || "";
      if (busca.trim() === atualBusca) return;
      const p = new URLSearchParams(params);
      if (busca.trim()) p.set("busca", busca.trim());
      else p.delete("busca");
      p.delete("pagina");
      setParams(p, { replace: true });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca]);

  const definir = (chave, valor) => {
    const p = new URLSearchParams(params);
    ["status", "situacao"].forEach((k) => chave === "status" && p.delete(k));
    if (valor) p.set(chave === "status" && valor === "abertos" ? "situacao" : chave, valor);
    else p.delete(chave);
    p.delete("pagina");
    setParams(p);
  };

  const subpastas = atual ? atual.filhas : arvore.raizes;
  const filtrando = Boolean(params.get("busca") || filtro || novos || urgentes);
  const podeCriarPasta = ehEscritorio || Boolean(atual);
  const podeEditar = atual && (ehEscritorio || atual.criadoPorId === usuario.id);

  const aposSalvarPasta = (nova) => {
    setModal(null);
    invalidarCache("/pastas");
    recarregarPastas();
    if (nova?.id) navegar(`/contratos/pasta/${nova.id}`);
  };

  const excluirPasta = async () => {
    try {
      await api.del(`/pastas/${atual.id}`);
      toast.sucesso("Pasta excluída");
      invalidarCache("/pastas");
      await recarregarPastas();
      navegar(atual.parentId ? `/contratos/pasta/${atual.parentId}` : "/contratos");
    } catch (err) {
      toast.erro("Não foi possível excluir", err.message);
    }
    setModal(null);
  };

  if (pastaId && listaPastas && !atual) {
    return <Vazio icone={Library} titulo="Pasta não encontrada" texto="Ela pode ter sido movida ou excluída." acao={<Link to="/contratos"><Botao variante="secundario">Voltar para Contratos</Botao></Link>} />;
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 rolagem-fina max-h-[calc(100dvh-8rem)] overflow-y-auto pr-1">
          <p className="mb-3 px-3 text-[0.62rem] font-semibold tracking-[0.28em] text-tinta-400 uppercase">Pastas</p>
          {listaPastas ? <ArvorePastas raizes={arvore.raizes} porId={arvore.porId} ativa={atual?.id} /> : <div className="space-y-2 px-3">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-6" />)}</div>}
        </div>
      </aside>

      <div className="min-w-0">
        {/* Cabeçalho com trilha */}
        <div className="mb-6 animate-surgir">
          <nav className="mb-2 flex flex-wrap items-center gap-1 text-xs text-tinta-400">
            <Link to="/contratos" className="hover:text-bronze-700">Contratos</Link>
            {caminho.map((p) => (
              <span key={p.id} className="flex items-center gap-1">
                <ChevronRight className="size-3" />
                <Link to={`/contratos/pasta/${p.id}`} className={cx(p.id === atual?.id ? "font-medium text-tinta-700" : "hover:text-bronze-700")}>{p.nome}</Link>
              </span>
            ))}
          </nav>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex items-center gap-3">
              {atual && (
                <Link to={atual.parentId ? `/contratos/pasta/${atual.parentId}` : "/contratos"} className="flex size-9 items-center justify-center rounded-lg text-tinta-400 transition hover:bg-white hover:text-tinta-800 lg:hidden" aria-label="Voltar">
                  <ChevronLeft className="size-5" />
                </Link>
              )}
              <div>
                <h1 className="titulo-serif text-[2.1rem] leading-tight font-semibold text-tinta-900 md:text-[2.5rem]">{atual ? atual.nome : "Contratos"}</h1>
                <p className="text-sm text-tinta-500">
                  {atual
                    ? atual.tipo === "INTEGRANTE"
                      ? "Pasta do integrante. Organize por cliente criando uma pasta para cada um."
                      : `${atual.soma.total} contrato${atual.soma.total === 1 ? "" : "s"} nesta pasta e subpastas.`
                    : ehEscritorio
                      ? "Todas as pastas, por integrante e por cliente."
                      : "Suas pastas e o histórico de cada contrato."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {podeCriarPasta && <Botao variante="secundario" icone={FolderPlus} onClick={() => setModal("criar")}>Nova pasta</Botao>}
              <Link to={`/novo${atual ? `?pasta=${atual.id}` : ""}`}><Botao icone={FilePlus2}>{ehEscritorio ? "Novo contrato" : "Enviar minuta"}</Botao></Link>
              {podeEditar && <MenuPasta podeMover={ehEscritorio} podeExcluir={ehEscritorio && atual.soma.total === 0 && atual.filhas.length === 0} aoEscolher={setModal} />}
            </div>
          </div>
        </div>

        {/* Subpastas */}
        {!filtrando && subpastas.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-[0.7rem] font-semibold tracking-[0.2em] text-tinta-400 uppercase">{atual ? "Pastas" : ehEscritorio ? "Integrantes e pastas" : "Pastas"}</h2>
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {subpastas.map((p, i) => <CartaoPasta key={p.id} pasta={p} i={i} />)}
            </div>
          </section>
        )}

        {/* Filtros */}
        <section className="cartao overflow-hidden">
          <div className="space-y-3 border-b border-papel-200 p-4 sm:p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-tinta-300" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder={atual ? `Buscar em "${atual.nome}"…` : "Buscar por título, código, partes, objeto…"}
                className="h-11 w-full rounded-xl border-0 bg-papel-50 pr-10 pl-10 text-sm ring-1 ring-papel-200 transition placeholder:text-tinta-300 focus:bg-white focus:ring-2 focus:ring-bronze-400 focus:outline-none"
              />
              {busca && (
                <button onClick={() => setBusca("")} className="absolute top-1/2 right-3 -translate-y-1/2 text-tinta-300 hover:text-tinta-600" aria-label="Limpar busca">
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="rolagem-fina -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {FILTROS.map((f) => (
                <button
                  key={f.id || "todos"}
                  onClick={() => definir("status", f.id)}
                  className={cx("shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition", filtro === f.id ? "bg-tinta-900 text-white" : "bg-papel-100 text-tinta-600 hover:bg-papel-200")}
                >
                  {f.rotulo}
                </button>
              ))}
              {(novos || urgentes) && (
                <button onClick={() => { const p = new URLSearchParams(params); p.delete("novos"); p.delete("prioridade"); setParams(p); }} className="flex shrink-0 items-center gap-1 rounded-full bg-bronze-100 px-3 py-1.5 text-xs font-medium text-bronze-700">
                  {novos ? "Ainda não abertos" : "Urgentes"} <X className="size-3" />
                </button>
              )}
            </div>
          </div>

          {erro ? (
            <div className="p-5"><ErroCarregar erro={erro} tentar={recarregar} /></div>
          ) : carregando ? (
            <div className="divide-y divide-papel-100">{[0, 1, 2, 3].map((i) => <div key={i} className="flex gap-4 px-5 py-4"><Esqueleto className="size-10" /><div className="flex-1 space-y-2"><Esqueleto className="h-4 w-1/2" /><Esqueleto className="h-3 w-1/3" /></div></div>)}</div>
          ) : dados.itens.length === 0 ? (
            <Vazio
              icone={FileSearch}
              titulo={filtrando ? "Nenhum contrato encontrado" : "Nenhum contrato aqui ainda"}
              texto={filtrando ? "Tente outros termos ou remova os filtros." : "Envie a primeira minuta para esta pasta."}
              acao={!filtrando && <Link to={`/novo${atual ? `?pasta=${atual.id}` : ""}`}><Botao icone={FilePlus2}>{ehEscritorio ? "Novo contrato" : "Enviar minuta"}</Botao></Link>}
            />
          ) : (
            <>
              <div className="divide-y divide-papel-100">
                {dados.itens.map((c, i) => <LinhaContrato key={c.id} c={c} i={i} mostrarPasta={!atual || atual.filhas.length > 0} />)}
              </div>
              {dados.paginas > 1 && (
                <div className="flex items-center justify-between border-t border-papel-200 px-5 py-3 text-xs text-tinta-500">
                  <span>{dados.total} contratos · página {dados.pagina} de {dados.paginas}</span>
                  <div className="flex gap-2">
                    <Botao variante="secundario" tamanho="sm" disabled={pagina <= 1} onClick={() => definir("pagina", String(pagina - 1))}>Anterior</Botao>
                    <Botao variante="secundario" tamanho="sm" disabled={pagina >= dados.paginas} onClick={() => definir("pagina", String(pagina + 1))}>Próxima</Botao>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {["criar", "renomear", "mover"].includes(modal) && <ModalPasta modo={modal} pasta={atual} pastaAtual={modal === "criar" ? atual : null} arvore={arvore} aoFechar={() => setModal(null)} aoSalvar={aposSalvarPasta} />}
      {modal === "excluir" && (
        <Modal aberto aoFechar={() => setModal(null)} titulo="Excluir pasta?" subtitulo={atual.nome} rodape={<><Botao variante="secundario" onClick={() => setModal(null)}>Cancelar</Botao><Botao variante="perigo" onClick={excluirPasta}>Excluir</Botao></>}>
          <p className="text-sm text-tinta-600">A pasta está vazia e será removida. Esta ação não pode ser desfeita.</p>
        </Modal>
      )}
    </div>
  );
}
