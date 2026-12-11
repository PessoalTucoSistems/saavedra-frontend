import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ChevronRight, Download, Upload, FileSignature, RefreshCw, MessageSquare, Info, History, GitCompareArrows, Eye, EyeOff, BookOpen, Send, Lock, Pencil, Trash2,
  CircleDot, Inbox, FolderInput, Check, Clock3, User2, CalendarDays, Flame, ArrowRightLeft, Ban, FileText,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { useApi, invalidarCache } from "../hooks/useApi";
import { api } from "../api/cliente";
import { Botao, StatusSelo, Urgente, Avatar, Abas, Modal, Campo, AreaTexto, Selecao, Interruptor, SoltarArquivo, BarraProgresso, Esqueleto, IconeArquivo, Vazio, ErroCarregar, cx } from "../components/ui";
import { Comparador } from "../components/contrato/Comparador";
import { Prazo } from "../components/contrato/Itens";
import { montarArvore, opcoesPastas } from "../components/contrato/Pastas";
import { STATUS, ETAPAS, indiceEtapa, PAPEL } from "../utils/status";
import { dataHora, data, relativo, bytes, valorCampo } from "../utils/formato";

// ---------------------------------------------------------------- régua de etapas
const Regua = ({ status }) => {
  const atual = indiceEtapa(status);
  if (status === "CANCELADO") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-tinta-50 px-5 py-4 text-sm text-tinta-500 ring-1 ring-tinta-100">
        <Ban className="size-5" /> Este contrato foi cancelado.
      </div>
    );
  }
  return (
    <ol className="grid grid-cols-4 gap-2">
      {ETAPAS.map((e, i) => {
        const feito = i < atual || status === "FINALIZADO";
        const agora = i === atual && status !== "FINALIZADO";
        const ajustes = agora && status === "AJUSTES";
        return (
          <li key={e} className="relative">
            <div className="mb-3 flex items-center">
              <span
                className={cx(
                  "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all duration-500",
                  feito ? "bg-bronze-500 text-white" : agora ? (ajustes ? "bg-bordo-500 text-white" : "bg-tinta-900 text-bronze-300") : "bg-papel-200 text-tinta-400",
                  agora && "animate-pulso",
                )}
                style={{ transitionDelay: `${i * 120}ms` }}
              >
                {feito ? <Check className="size-4" /> : i + 1}
              </span>
              {i < ETAPAS.length - 1 && (
                <div className="mx-1.5 h-0.5 flex-1 overflow-hidden rounded bg-papel-300">
                  <div className="h-full origin-left bg-bronze-500 transition-transform duration-700" style={{ transform: `scaleX(${i < atual || status === "FINALIZADO" ? 1 : 0})`, transitionDelay: `${i * 150 + 200}ms` }} />
                </div>
              )}
            </div>
            <p className={cx("text-xs font-medium sm:text-sm", feito || agora ? "text-tinta-900" : "text-tinta-400")}>{ajustes ? "Ajustes" : STATUS[e].curto}</p>
            {agora && <p className="mt-0.5 hidden text-xs text-tinta-500 sm:block">{STATUS[status].descricao}</p>}
          </li>
        );
      })}
    </ol>
  );
};

// ---------------------------------------------------------------- minuta final
const FaixaFinal = ({ contrato, aoBaixar }) => (
  <section className="textura-linhas relative mb-6 animate-surgir overflow-hidden rounded-2xl bg-tinta-900 p-6 text-papel-100 sm:p-8">
    <div className="absolute -top-20 -right-10 size-64 rounded-full bg-salvia-500/20 blur-3xl" />
    <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
      <div className="flex size-24 shrink-0 animate-selo items-center justify-center rounded-full border-[3px] border-double border-bronze-400 text-bronze-300">
        <div className="text-center leading-tight">
          <FileSignature className="mx-auto size-7" strokeWidth={1.5} />
          <p className="mt-1 text-[0.55rem] font-semibold tracking-[0.2em] uppercase">Assinado</p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-bronze-400 uppercase">Minuta final disponível</p>
        <p className="titulo-serif mt-1 text-2xl font-semibold sm:text-3xl">Contrato finalizado em {data(contrato.finalizadoEm)}</p>
        <p className="mt-1 truncate text-sm text-tinta-300">{contrato.arquivoFinal.nome} · {bytes(contrato.arquivoFinal.tamanho)}</p>
      </div>
      <Botao variante="ouro" tamanho="lg" icone={Download} onClick={aoBaixar}>Baixar minuta assinada</Botao>
    </div>
  </section>
);

// ---------------------------------------------------------------- versões
const ResumoVersao = ({ resumo }) => {
  if (!resumo) return null;
  const itens = [
    { n: resumo.incluidas, t: "incluída", c: "text-salvia-600 bg-salvia-50" },
    { n: resumo.alteradas, t: "alterada", c: "text-bronze-700 bg-bronze-100" },
    { n: resumo.removidas, t: "removida", c: "text-bordo-600 bg-bordo-50" },
  ].filter((i) => i.n);
  if (!itens.length) return <span className="text-xs text-tinta-400">Sem alterações de texto em relação à v{resumo.comparadaCom}</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {itens.map((i) => <span key={i.t} className={cx("rounded-full px-2 py-0.5 text-[0.68rem] font-medium", i.c)}>{i.n} {i.t}{i.n > 1 ? "s" : ""}</span>)}
      <span className="text-[0.68rem] text-tinta-400">vs v{resumo.comparadaCom}</span>
    </span>
  );
};

const ListaVersoes = ({ contrato, aoLer, aoComparar, aoAlternar }) => {
  const toast = useToast();
  const { ehEscritorio } = useAuth();
  return (
    <ol className="relative space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[1.2rem] before:w-px before:bg-papel-300">
      {contrato.versoes.map((v, i) => {
        const anterior = contrato.versoes.slice(i + 1).find((x) => x.comparavel);
        const escritorio = v.origem === "ESCRITORIO";
        return (
          <li key={v.id} className="escalonar relative flex gap-4" style={{ "--i": i }}>
            <span className={cx("relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full font-serif text-sm font-semibold ring-4 ring-papel-100", escritorio ? "bg-tinta-900 text-bronze-300" : "bg-white text-tinta-700 shadow-card")}>
              v{v.numero}
            </span>
            <div className={cx("min-w-0 flex-1 rounded-xl bg-white p-4 shadow-card", i === 0 && "ring-1 ring-bronze-300")}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-tinta-900">
                    {escritorio ? "Revisão do escritório" : "Versão do cliente"}
                    {i === 0 && <span className="rounded-full bg-bronze-100 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-bronze-700 uppercase">Atual</span>}
                    {ehEscritorio && escritorio && !v.compartilhada && <span className="inline-flex items-center gap-1 rounded-full bg-tinta-100 px-2 py-0.5 text-[0.65rem] font-medium text-tinta-600"><EyeOff className="size-3" /> Oculta do cliente</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-tinta-400">{v.autor?.nome} · {dataHora(v.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {v.comparavel && <Botao variante="fantasma" tamanho="sm" icone={BookOpen} onClick={() => aoLer(v)}>Ler</Botao>}
                  {v.comparavel && anterior && <Botao variante="fantasma" tamanho="sm" icone={GitCompareArrows} onClick={() => aoComparar(anterior.id, v.id)}>Comparar</Botao>}
                  <Botao variante="fantasma" tamanho="sm" icone={Download} onClick={() => api.baixar(v.arquivo.id, v.arquivo.nome).catch((e) => toast.erro("Falha no download", e.message))}>Baixar</Botao>
                  {ehEscritorio && escritorio && (
                    <Botao variante="fantasma" tamanho="sm" icone={v.compartilhada ? EyeOff : Eye} onClick={() => aoAlternar(v)}>{v.compartilhada ? "Ocultar" : "Compartilhar"}</Botao>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-lg bg-papel-50 px-3 py-2">
                <IconeArquivo nome={v.arquivo.nome} className="size-8" />
                <span className="min-w-0 truncate text-xs text-tinta-600">{v.arquivo.nome}</span>
                <span className="ml-auto shrink-0 text-xs text-tinta-400">{bytes(v.arquivo.tamanho)}</span>
              </div>
              {v.nota && <p className="mt-3 border-l-2 border-bronze-300 pl-3 text-sm whitespace-pre-line text-tinta-700">{v.nota}</p>}
              {v.resumo && <div className="mt-3"><ResumoVersao resumo={v.resumo} /></div>}
              {!v.comparavel && <p className="mt-2 text-xs text-tinta-400">Arquivo .doc antigo: prévia e comparação indisponíveis.</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

// ---------------------------------------------------------------- conversa
const Conversa = ({ contrato, aoEnviar }) => {
  const { usuario, ehEscritorio } = useAuth();
  const [texto, setTexto] = useState("");
  const [interna, setInterna] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const fim = useRef(null);
  useEffect(() => { fim.current?.scrollIntoView({ block: "nearest" }); }, [contrato.mensagens.length]);

  const enviar = async (e) => {
    e?.preventDefault();
    if (!texto.trim()) return;
    setEnviando(true);
    const ok = await aoEnviar(texto, interna);
    setEnviando(false);
    if (ok) setTexto("");
  };

  return (
    <div className="cartao flex flex-col overflow-hidden">
      <div className="rolagem-fina max-h-[60vh] min-h-64 space-y-4 overflow-y-auto bg-papel-50/60 p-4 sm:p-6">
        {contrato.mensagens.length === 0 && <p className="py-16 text-center text-sm text-tinta-400">Nenhuma mensagem ainda. Use este espaço para alinhar dúvidas sobre o contrato.</p>}
        {contrato.mensagens.map((m, i) => {
          const minha = m.autorId === usuario.id;
          return (
            <div key={m.id} className={cx("escalonar flex gap-2.5", minha && "flex-row-reverse")} style={{ "--i": Math.min(i, 8) }}>
              <Avatar nome={m.autor?.nome} papel={m.autor?.papel} tamanho="size-8" />
              <div className={cx("max-w-[80%] sm:max-w-[70%]", minha && "items-end text-right")}>
                <p className="mb-1 text-[0.7rem] text-tinta-400">
                  {m.autor?.nome} · {relativo(m.createdAt)}
                  {m.interna && <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-bronze-100 px-1.5 text-bronze-700"><Lock className="size-2.5" /> interna</span>}
                </p>
                <div
                  className={cx(
                    "inline-block rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed whitespace-pre-wrap",
                    m.interna ? "bg-bronze-100/70 text-tinta-800 ring-1 ring-bronze-200" : minha ? "rounded-tr-sm bg-tinta-900 text-papel-100" : "rounded-tl-sm bg-white text-tinta-800 shadow-card",
                  )}
                >
                  {m.texto}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={fim} />
      </div>
      {contrato.permissoes.conversar && (
        <form onSubmit={enviar} className="border-t border-papel-200 bg-white p-3 sm:p-4">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === "Enter" && enviar()}
            rows={2}
            maxLength={5000}
            placeholder={interna ? "Nota interna (o cliente não vê)…" : "Escreva uma mensagem…"}
            className={cx("w-full resize-none rounded-xl border-0 px-3.5 py-2.5 text-sm ring-1 transition focus:ring-2 focus:ring-bronze-400 focus:outline-none", interna ? "bg-bronze-100/40 ring-bronze-200" : "bg-papel-50 ring-papel-200")}
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            {ehEscritorio ? <Interruptor ligado={interna} aoMudar={setInterna} rotulo="Nota interna" /> : <span className="hidden text-xs text-tinta-400 sm:block">Ctrl + Enter para enviar</span>}
            <Botao type="submit" tamanho="sm" icone={Send} carregando={enviando} disabled={!texto.trim()}>Enviar</Botao>
          </div>
        </form>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- histórico
const ICONE_EVENTO = { CRIADO: Inbox, STATUS: CircleDot, VERSAO: RefreshCw, FINAL: FileSignature, VISTO: Eye, EDICAO: Pencil, MOVIDO: FolderInput, DOWNLOAD: Download };

const Historico = ({ eventos }) => (
  <div className="cartao p-5 sm:p-6">
    <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-papel-300">
      {eventos.map((e, i) => {
        const Icone = ICONE_EVENTO[e.tipo] || CircleDot;
        return (
          <li key={e.id} className="escalonar relative flex gap-4" style={{ "--i": Math.min(i, 10) }}>
            <span className={cx("relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white", e.tipo === "FINAL" ? "bg-salvia-50 text-salvia-600" : e.interno ? "bg-tinta-50 text-tinta-400" : "bg-bronze-100 text-bronze-600")}>
              <Icone className="size-3.5" />
            </span>
            <div className="min-w-0 pt-1">
              <p className="text-sm text-tinta-800">
                {e.descricao}
                {e.interno && <span className="ml-2 rounded bg-tinta-50 px-1.5 py-0.5 text-[0.65rem] text-tinta-400">interno</span>}
              </p>
              {e.dados?.mensagem && <p className="mt-1 border-l-2 border-papel-300 pl-2 text-xs text-tinta-500">{e.dados.mensagem}</p>}
              <p className="mt-0.5 text-xs text-tinta-400">{e.usuario?.nome || "Sistema"} · {dataHora(e.createdAt)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  </div>
);

// ---------------------------------------------------------------- modais
const ModalArquivo = ({ titulo, subtitulo, aceitar, detalhe, rotulo, extras, botao, aoEnviar, aoFechar }) => {
  const [arquivo, setArquivo] = useState(null);
  const [progresso, setProgresso] = useState(null);
  const enviar = async () => {
    setProgresso(0);
    const ok = await aoEnviar(arquivo, setProgresso);
    if (!ok) setProgresso(null);
  };
  return (
    <Modal
      aberto
      aoFechar={progresso === null ? aoFechar : undefined}
      titulo={titulo}
      subtitulo={subtitulo}
      rodape={
        <>
          <Botao variante="secundario" onClick={aoFechar} disabled={progresso !== null}>Cancelar</Botao>
          <Botao onClick={enviar} disabled={!arquivo} carregando={progresso !== null} icone={Upload}>{botao}</Botao>
        </>
      }
    >
      <div className="space-y-5">
        <SoltarArquivo arquivo={arquivo} aoEscolher={setArquivo} aceitar={aceitar} detalhe={detalhe} rotulo={rotulo} />
        {extras}
        {progresso !== null && <BarraProgresso valor={progresso} />}
      </div>
    </Modal>
  );
};

const ModalStatus = ({ contrato, aoFechar, aoSalvar }) => {
  const [status, setStatus] = useState(contrato.status === "RECEBIDO" ? "EM_ANALISE" : contrato.status);
  const [mensagem, setMensagem] = useState("");
  const [salvando, setSalvando] = useState(false);
  const opcoes = ["RECEBIDO", "EM_ANALISE", "AJUSTES", "ASSINATURA", "FINALIZADO", "CANCELADO"].filter((s) => s !== "FINALIZADO" || contrato.finalArquivoId);
  const salvar = async () => {
    setSalvando(true);
    const ok = await aoSalvar(status, mensagem);
    if (!ok) setSalvando(false);
  };
  return (
    <Modal aberto aoFechar={aoFechar} titulo="Alterar status" subtitulo="O cliente é avisado da mudança." rodape={<><Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao onClick={salvar} carregando={salvando} disabled={status === contrato.status}>Salvar</Botao></>}>
      <div className="space-y-2">
        {opcoes.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cx("flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 transition", status === s ? "bg-white ring-2 ring-bronze-500" : "bg-white/60 ring-papel-200 hover:ring-papel-400")}>
            <span className={cx("size-2.5 rounded-full", STATUS[s].ponto)} />
            <span className="flex-1">
              <span className="block text-sm font-medium text-tinta-900">{STATUS[s].rotulo}{s === contrato.status && <span className="ml-2 text-xs font-normal text-tinta-400">(atual)</span>}</span>
              <span className="block text-xs text-tinta-400">{STATUS[s].descricao}</span>
            </span>
            {status === s && <Check className="size-4 text-bronze-600" />}
          </button>
        ))}
        {!contrato.finalArquivoId && <p className="px-1 pt-1 text-xs text-tinta-400">Para finalizar, use “Minuta final assinada”.</p>}
      </div>
      <AreaTexto className="mt-5" rotulo={status === "AJUSTES" ? "Quais ajustes o cliente precisa fazer?" : "Mensagem ao cliente (opcional)"} obrigatorio={status === "AJUSTES"} value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={3} maxLength={3000} />
    </Modal>
  );
};

const ModalEditar = ({ contrato, aoFechar, aoSalvar }) => {
  const { dados: escritorio } = useApi("/escritorio");
  const { dados: listaPastas } = useApi("/pastas");
  const opcoes = useMemo(() => opcoesPastas(montarArvore(listaPastas || []).raizes), [listaPastas]);
  const [form, setForm] = useState({ titulo: contrato.titulo, prioridade: contrato.prioridade, prazoDesejado: contrato.prazoDesejado || "", responsavelId: contrato.responsavelId || "", pastaId: contrato.pastaId });
  const [salvando, setSalvando] = useState(false);
  const mudar = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const salvar = async () => {
    setSalvando(true);
    const ok = await aoSalvar({ titulo: form.titulo, prioridade: form.prioridade, prazoDesejado: form.prazoDesejado || null, responsavelId: form.responsavelId ? Number(form.responsavelId) : null, pastaId: Number(form.pastaId) });
    if (!ok) setSalvando(false);
  };
  return (
    <Modal aberto aoFechar={aoFechar} titulo="Editar contrato" subtitulo={contrato.codigo} rodape={<><Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao onClick={salvar} carregando={salvando}>Salvar</Botao></>}>
      <div className="space-y-4">
        <Campo rotulo="Título" value={form.titulo} onChange={mudar("titulo")} maxLength={200} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Selecao rotulo="Prioridade" value={form.prioridade} onChange={mudar("prioridade")}>
            <option value="NORMAL">Normal</option>
            <option value="URGENTE">Urgente</option>
          </Selecao>
          <Campo rotulo="Prazo desejado" type="date" value={form.prazoDesejado} onChange={mudar("prazoDesejado")} />
        </div>
        <Selecao rotulo="Responsável no escritório" value={form.responsavelId} onChange={mudar("responsavelId")}>
          <option value="">Sem responsável</option>
          {(escritorio || []).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </Selecao>
        <Selecao rotulo="Pasta" value={form.pastaId} onChange={mudar("pastaId")}>
          {opcoes.map((o) => <option key={o.id} value={o.id}>{"  ".repeat(o.nivel * 2)}{o.nome}</option>)}
        </Selecao>
      </div>
    </Modal>
  );
};

const ModalPrevia = ({ contratoId, versao, aoFechar }) => {
  const { dados, erro } = useApi(`/contratos/${contratoId}/versoes/${versao.id}/previa`, { frescorMs: 300_000 });
  return (
    <Modal aberto aoFechar={aoFechar} titulo={`Minuta v${versao.numero}`} subtitulo={versao.arquivo.nome} largura="max-w-4xl">
      <div className="-mx-6 -my-5 bg-papel-200/60 px-3 py-6 sm:px-8">
        <div className="mx-auto max-w-[48rem] rounded-sm bg-white px-6 py-10 shadow-elevado sm:px-14 sm:py-14">
          {erro ? <p className="text-sm text-bordo-500">{erro.message}</p> : !dados ? <div className="space-y-3">{[...Array(8)].map((_, i) => <Esqueleto key={i} className="h-4" />)}</div> : <div className="documento" dangerouslySetInnerHTML={{ __html: dados.html }} />}
        </div>
      </div>
    </Modal>
  );
};

// ---------------------------------------------------------------- página
export default function Contrato() {
  const { id } = useParams();
  const navegar = useNavigate();
  const toast = useToast();
  const { ehEscritorio, ehAdmin } = useAuth();
  const { dados: c, erro, carregando, recarregar, setDados } = useApi(`/contratos/${id}`, { frescorMs: 5000 });
  const [aba, setAba] = useState("versoes");
  const [modal, setModal] = useState(null);
  const [lendo, setLendo] = useState(null);
  const [comparacao, setComparacao] = useState(null);
  const [nota, setNota] = useState("");
  const [compartilhar, setCompartilhar] = useState(true);
  const comparadorRef = useRef(null);

  if (carregando) return <div className="space-y-5"><Esqueleto className="h-5 w-64" /><Esqueleto className="h-12 w-[32rem] max-w-full" /><Esqueleto className="h-24" /><Esqueleto className="h-80" /></div>;
  if (erro) return erro.status === 404 ? <Vazio icone={FileText} titulo="Contrato não encontrado" texto="Ele pode ter sido removido ou você não tem acesso." acao={<Link to="/contratos"><Botao variante="secundario">Ver contratos</Botao></Link>} /> : <ErroCarregar erro={erro} tentar={recarregar} />;

  const atualizar = async () => { invalidarCache(); await recarregar(); };
  const falha = (titulo) => (e) => { toast.erro(titulo, e.message); return false; };
  const fechar = () => { setModal(null); setNota(""); setCompartilhar(true); };

  const enviarVersao = (arquivo, aoProgredir) => {
    const f = new FormData();
    f.append("arquivo", arquivo, arquivo.name);
    f.append("nota", nota);
    if (ehEscritorio) f.append("compartilhada", String(compartilhar));
    return api.enviar("POST", `/contratos/${c.id}/versoes`, f, aoProgredir).then(async (v) => {
      toast.sucesso(`Versão v${v.numero} anexada`, v.resumo ? "O histórico de cláusulas foi atualizado." : undefined);
      fechar();
      await atualizar();
      setAba("versoes");
      return true;
    }, falha("Não foi possível enviar"));
  };

  const enviarFinal = (arquivo, aoProgredir) => {
    const f = new FormData();
    f.append("arquivo", arquivo, arquivo.name);
    f.append("mensagem", nota);
    return api.enviar("POST", `/contratos/${c.id}/final`, f, aoProgredir).then(async () => {
      toast.sucesso("Contrato finalizado", "O cliente foi avisado e já pode baixar a minuta assinada.");
      fechar();
      await atualizar();
      return true;
    }, falha("Não foi possível enviar"));
  };

  const salvarStatus = (status, mensagem) =>
    api.put(`/contratos/${c.id}/status`, { status, mensagem }).then(async () => {
      toast.sucesso(`Status: ${STATUS[status].rotulo}`, "O cliente foi avisado.");
      fechar();
      await atualizar();
      return true;
    }, falha("Não foi possível alterar"));

  const salvarEdicao = (dados) =>
    api.put(`/contratos/${c.id}`, dados).then(async () => {
      toast.sucesso("Contrato atualizado");
      fechar();
      await atualizar();
      return true;
    }, falha("Não foi possível salvar"));

  const alternarVersao = (v) =>
    api.put(`/contratos/${c.id}/versoes/${v.id}`, { compartilhada: !v.compartilhada }).then(async () => {
      toast.sucesso(v.compartilhada ? "Versão ocultada do cliente" : "Versão compartilhada", v.compartilhada ? undefined : "O cliente foi avisado.");
      await atualizar();
    }, falha("Não foi possível alterar"));

  const enviarMensagem = (texto, interna) =>
    api.post(`/contratos/${c.id}/mensagens`, { texto, interna }).then((m) => {
      setDados((d) => ({ ...d, mensagens: [...d.mensagens, m] }));
      return true;
    }, falha("Não foi possível enviar"));

  const excluir = () =>
    api.del(`/contratos/${c.id}`).then(() => {
      toast.sucesso("Contrato excluído");
      invalidarCache();
      navegar("/contratos");
    }, falha("Não foi possível excluir"));

  const comparar = (de, para) => {
    setComparacao({ de, para, em: Date.now() });
    setAba("clausulas");
    setTimeout(() => comparadorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const baixarFinal = () => api.baixar(c.arquivoFinal.id, c.arquivoFinal.nome).catch(falha("Falha no download"));
  const encerrado = ["FINALIZADO", "CANCELADO"].includes(c.status);

  const abas = [
    { id: "versoes", rotulo: "Versões", icone: History, contador: c.versoes.length },
    { id: "clausulas", rotulo: "Histórico de cláusulas", icone: GitCompareArrows },
    { id: "conversa", rotulo: "Conversa", icone: MessageSquare, contador: c.mensagens.length },
    { id: "informacoes", rotulo: "Informações", icone: Info },
    { id: "historico", rotulo: "Linha do tempo", icone: Clock3 },
  ];

  return (
    <>
      {/* Cabeçalho */}
      <div className="mb-6 animate-surgir">
        <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-tinta-400">
          <Link to="/contratos" className="hover:text-bronze-700">Contratos</Link>
          {c.caminho.map((p) => (
            <span key={p.id} className="flex items-center gap-1">
              <ChevronRight className="size-3" />
              <Link to={`/contratos/pasta/${p.id}`} className="hover:text-bronze-700">{p.nome}</Link>
            </span>
          ))}
        </nav>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-white px-2 py-1 font-mono text-xs text-tinta-600 shadow-card">{c.codigo}</span>
              <StatusSelo status={c.status} />
              {c.prioridade === "URGENTE" && !encerrado && <Urgente />}
            </div>
            <h1 className="titulo-serif text-[2rem] leading-tight font-semibold text-tinta-900 md:text-[2.6rem]">{c.titulo}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-tinta-500">
              <span className="inline-flex items-center gap-1.5"><User2 className="size-4 text-tinta-300" /> {c.solicitante?.nome}</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4 text-tinta-300" /> Recebido em {dataHora(c.createdAt)}</span>
              {c.responsavel && <span className="inline-flex items-center gap-1.5"><FileSignature className="size-4 text-tinta-300" /> {c.responsavel.nome}</span>}
              {c.prazoDesejado && <span className="inline-flex items-center gap-1.5">Prazo {data(c.prazoDesejado)} <Prazo iso={c.prazoDesejado} finalizado={encerrado} /></span>}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {ehEscritorio ? (
              <>
                <Botao variante="secundario" icone={ArrowRightLeft} onClick={() => setModal("status")}>Status</Botao>
                <Botao variante="secundario" icone={Upload} onClick={() => setModal("versao")}>Anexar revisão</Botao>
                <Botao variante={c.status === "ASSINATURA" ? "ouro" : "primario"} icone={FileSignature} onClick={() => setModal("final")}>{c.finalArquivoId ? "Substituir final" : "Minuta final assinada"}</Botao>
                <Botao variante="fantasma" icone={Pencil} onClick={() => setModal("editar")} aria-label="Editar" />
                {ehAdmin && <Botao variante="fantasma" icone={Trash2} onClick={() => setModal("excluir")} aria-label="Excluir" className="text-bordo-500 hover:text-bordo-600" />}
              </>
            ) : (
              c.permissoes.enviarVersao && <Botao variante={c.status === "AJUSTES" ? "ouro" : "secundario"} icone={Upload} onClick={() => setModal("versao")}>Enviar nova versão</Botao>
            )}
          </div>
        </div>
      </div>

      {c.status === "FINALIZADO" && c.arquivoFinal && <FaixaFinal contrato={c} aoBaixar={baixarFinal} />}

      {!ehEscritorio && c.status === "AJUSTES" && (
        <div className="mb-6 flex animate-surgir items-start gap-3 rounded-xl bg-bordo-50 px-5 py-4 ring-1 ring-bordo-100">
          <Flame className="mt-0.5 size-5 shrink-0 text-bordo-500" />
          <div className="text-sm">
            <p className="font-medium text-bordo-700">O escritório pediu ajustes neste contrato.</p>
            <p className="mt-0.5 text-bordo-600">Veja a mensagem na aba Conversa e envie a nova versão da minuta.</p>
          </div>
        </div>
      )}

      <div className="cartao mb-6 animate-surgir p-5 sm:p-6 [animation-delay:120ms]"><Regua status={c.status} /></div>

      <Abas abas={abas} ativa={aba} aoMudar={setAba} />
      <div className="mt-4" ref={comparadorRef}>
        {aba === "versoes" && <ListaVersoes contrato={c} aoLer={setLendo} aoComparar={comparar} aoAlternar={alternarVersao} />}
        {aba === "clausulas" && <Comparador contratoId={c.id} versoes={c.versoes} inicial={comparacao} />}
        {aba === "conversa" && <Conversa contrato={c} aoEnviar={enviarMensagem} />}
        {aba === "historico" && <Historico eventos={c.eventos} />}
        {aba === "informacoes" && (
          <div className="cartao p-5 sm:p-7">
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {c.campos.map((campo) => (
                <div key={campo.chave} className={campo.tipo === "texto_longo" ? "sm:col-span-2" : ""}>
                  <dt className="text-xs font-medium tracking-wide text-tinta-400 uppercase">{campo.rotulo}</dt>
                  <dd className="mt-1 text-sm whitespace-pre-line text-tinta-900">{valorCampo(campo)}</dd>
                </div>
              ))}
              <div>
                <dt className="text-xs font-medium tracking-wide text-tinta-400 uppercase">Solicitante</dt>
                <dd className="mt-1 text-sm text-tinta-900">{c.solicitante?.nome} <span className="text-tinta-400">· {c.solicitante?.cargo || PAPEL[c.solicitante?.papel]}</span></dd>
              </div>
              <div>
                <dt className="text-xs font-medium tracking-wide text-tinta-400 uppercase">Prioridade</dt>
                <dd className="mt-1 text-sm text-tinta-900">{c.prioridade === "URGENTE" ? "Urgente" : "Normal"}</dd>
              </div>
            </dl>
            {c.campos.length === 0 && <p className="text-sm text-tinta-400">Nenhuma informação adicional.</p>}
          </div>
        )}
      </div>

      {modal === "versao" && (
        <ModalArquivo
          titulo={ehEscritorio ? "Anexar revisão" : "Enviar nova versão"}
          subtitulo={ehEscritorio ? "Envie o .docx revisado: o sistema identifica as cláusulas alteradas." : "Envie a minuta ajustada em Word."}
          botao="Enviar versão"
          aceitar=".docx,.doc"
          detalhe="ou clique para escolher · .docx até 20 MB"
          aoFechar={fechar}
          aoEnviar={enviarVersao}
          extras={
            <>
              <AreaTexto rotulo={ehEscritorio ? "O que foi alterado (nota da revisão)" : "O que mudou nesta versão"} value={nota} onChange={(e) => setNota(e.target.value)} rows={3} maxLength={3000} placeholder={ehEscritorio ? "Ex.: Incluí cláusula de confidencialidade e ajustei a multa para 2%." : ""} />
              {ehEscritorio && <Interruptor ligado={compartilhar} aoMudar={setCompartilhar} rotulo="Compartilhar com o cliente" descricao="Desligado, a versão fica como rascunho interno e pode ser compartilhada depois." />}
            </>
          }
        />
      )}
      {modal === "final" && (
        <ModalArquivo
          titulo="Minuta final assinada"
          subtitulo="O contrato será finalizado e o cliente avisado para baixar."
          botao="Finalizar contrato"
          rotulo="Arraste o contrato assinado aqui"
          aceitar=".pdf,.docx,.doc"
          detalhe="PDF assinado (ou .docx) até 20 MB"
          aoFechar={fechar}
          aoEnviar={enviarFinal}
          extras={<AreaTexto rotulo="Mensagem ao cliente (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} rows={2} maxLength={3000} />}
        />
      )}
      {modal === "status" && <ModalStatus contrato={c} aoFechar={fechar} aoSalvar={salvarStatus} />}
      {modal === "editar" && <ModalEditar contrato={c} aoFechar={fechar} aoSalvar={salvarEdicao} />}
      {modal === "excluir" && (
        <Modal aberto aoFechar={fechar} titulo="Excluir contrato?" subtitulo={`${c.codigo} · ${c.titulo}`} rodape={<><Botao variante="secundario" onClick={fechar}>Cancelar</Botao><Botao variante="perigo" onClick={excluir}>Excluir definitivamente</Botao></>}>
          <p className="text-sm text-tinta-600">Todas as versões, mensagens e arquivos deste contrato serão apagados. Para apenas encerrar, prefira alterar o status para “Cancelado”.</p>
        </Modal>
      )}
      {lendo && <ModalPrevia contratoId={c.id} versao={lendo} aoFechar={() => setLendo(null)} />}
    </>
  );
}
