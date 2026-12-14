import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sparkles, X, Paperclip, ArrowUp, Square, FileText, RotateCcw, Copy, Check, Scale, BookOpen, Compass, FileSearch, Loader2, AlertTriangle } from "lucide-react";
import { api } from "../../api/cliente";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { cx } from "../ui";

const ACEITOS = ".docx,.pdf,.txt";
const MAX_MB = 20;
const novoId = () => Math.random().toString(36).slice(2);
const milhares = (n) => (n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n));

// Sugestões da tela inicial, conforme o papel e a tela aberta.
const sugestoes = ({ escritorio, noContrato }) => [
  ...(noContrato
    ? [
        { icone: FileSearch, texto: "Analise a minuta deste contrato e aponte os riscos", contrato: true },
        { icone: FileText, texto: "Faça um resumo executivo desta minuta", contrato: true },
      ]
    : [{ icone: FileSearch, texto: "Quero enviar um contrato para você analisar", anexar: true }]),
  escritorio
    ? { icone: Compass, texto: "Como anexo uma revisão e compartilho com o cliente?" }
    : { icone: Compass, texto: "Como envio uma minuta para o escritório?" },
  { icone: Scale, texto: "Qual o limite da multa (cláusula penal) em um contrato?" },
  { icone: BookOpen, texto: escritorio ? "Sugira uma cláusula de confidencialidade com LGPD" : "O que significa cada status do contrato?" },
];

const Markdown = ({ texto }) => (
  <div className="ia-md">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ node: _n, ...p }) => <a {...p} target="_blank" rel="noopener noreferrer" /> }}>
      {texto}
    </ReactMarkdown>
  </div>
);

const Digitando = () => (
  <span className="flex items-center gap-1 py-1.5" aria-label="A assistente está escrevendo">
    {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-[digitando_1.2s_ease-in-out_infinite] rounded-full bg-bronze-400" style={{ animationDelay: `${i * 0.15}s` }} />)}
  </span>
);

const BotaoCopiar = ({ texto }) => {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => navigator.clipboard?.writeText(texto).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); })}
      className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[0.7rem] text-tinta-400 transition hover:bg-papel-100 hover:text-tinta-700"
    >
      {ok ? <Check className="size-3.5 text-salvia-500" /> : <Copy className="size-3.5" />} {ok ? "Copiado" : "Copiar"}
    </button>
  );
};

const ChipDocumento = ({ doc, aoRemover, pequeno }) => (
  <span className={cx("inline-flex max-w-full items-center gap-2 rounded-lg bg-bronze-100/70 text-bronze-700 ring-1 ring-bronze-300/50", pequeno ? "px-2 py-1 text-[0.7rem]" : "px-2.5 py-1.5 text-xs")}>
    <FileText className={cx("shrink-0", pequeno ? "size-3.5" : "size-4")} />
    <span className="truncate font-medium">{doc.nome}</span>
    {doc.caracteres ? <span className="shrink-0 text-bronze-600/70">· {milhares(doc.caracteres)} caracteres{doc.truncado ? " (cortado)" : ""}</span> : null}
    {aoRemover && (
      <button onClick={aoRemover} className="-mr-0.5 shrink-0 rounded p-0.5 hover:bg-bronze-200" aria-label="Remover documento">
        <X className="size-3.5" />
      </button>
    )}
  </span>
);

export default function PainelChat({ aberto, aoFechar, ativa }) {
  const { usuario, ehEscritorio } = useAuth();
  const toast = useToast();
  const local = useLocation();
  const chave = `sa_ia_${usuario.id}`;
  const salvo = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem(chave)) || {}; } catch { return {}; }
  }, [chave]);

  const [mensagens, setMensagens] = useState(salvo.mensagens || []);
  const [documento, setDocumento] = useState(salvo.documento || null);
  const [docNovo, setDocNovo] = useState(false); // anexado e ainda não usado numa mensagem
  const [rascunho, setRascunho] = useState("");
  const [gerando, setGerando] = useState(false);
  const [lendo, setLendo] = useState(null); // progresso do upload ou "contrato"
  const [arrastando, setArrastando] = useState(false);
  const cancelar = useRef(null);
  const lista = useRef(null);
  const campo = useRef(null);
  const seletor = useRef(null);

  const contratoId = /^\/contratos\/(\d+)/.exec(local.pathname)?.[1];

  // Conversa fica salva na aba (sessionStorage) até fechar o navegador.
  useEffect(() => {
    if (gerando) return;
    try { sessionStorage.setItem(chave, JSON.stringify({ mensagens: mensagens.slice(-40), documento })); } catch { /* cota cheia */ }
  }, [mensagens, documento, gerando, chave]);

  useEffect(() => {
    if (aberto) setTimeout(() => campo.current?.focus(), 250);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return undefined;
    const esc = (e) => e.key === "Escape" && !gerando && aoFechar();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [aberto, gerando, aoFechar]);

  // Rola para o fim enquanto a resposta chega (se o usuário não subiu a lista).
  const ultimo = mensagens[mensagens.length - 1]?.texto;
  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [ultimo, mensagens.length]);

  // Ajusta a altura da caixa de texto ao conteúdo.
  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [rascunho]);

  const anexarArquivo = async (arquivo) => {
    if (!arquivo) return;
    const ext = arquivo.name.toLowerCase().split(".").pop();
    if (!["docx", "pdf", "txt"].includes(ext)) return toast.erro("Formato não aceito", "Envie um arquivo .docx, .pdf ou .txt.");
    if (arquivo.size > MAX_MB * 1024 * 1024) return toast.erro("Arquivo muito grande", `O limite é ${MAX_MB} MB.`);
    const fd = new FormData();
    fd.append("arquivo", arquivo);
    setLendo(0);
    try {
      const doc = await api.enviar("POST", "/ia/arquivo", fd, setLendo);
      setDocumento(doc);
      setDocNovo(true);
      campo.current?.focus();
    } catch (erro) {
      toast.erro("Não foi possível ler o arquivo", erro.message);
    } finally {
      setLendo(null);
    }
  };

  const usarContrato = async () => {
    if (!contratoId) return null;
    setLendo("contrato");
    try {
      const doc = { ...(await api.get(`/ia/contratos/${contratoId}`)), contratoId };
      setDocumento(doc);
      setDocNovo(true);
      return doc;
    } catch (erro) {
      toast.erro("Não foi possível ler a minuta", erro.message);
      return null;
    } finally {
      setLendo(null);
    }
  };

  const enviar = async (texto, docForcado, base = mensagens) => {
    const pergunta = (texto ?? rascunho).trim();
    if (!pergunta || gerando || lendo !== null) return;
    const doc = docForcado || documento;
    const anexo = docForcado || docNovo ? doc?.nome : undefined;
    const historico = [...base.filter((m) => !m.erro && m.texto), { id: novoId(), papel: "usuario", texto: pergunta, anexo }];
    const idResposta = novoId();
    setMensagens([...historico, { id: idResposta, papel: "assistente", texto: "" }]);
    setRascunho("");
    setDocNovo(false);
    setGerando(true);
    const controle = new AbortController();
    cancelar.current = controle;
    const atualizar = (mudanca) => setMensagens((ms) => ms.map((m) => (m.id === idResposta ? { ...m, ...mudanca } : m)));
    try {
      await api.transmitir(
        "/ia/chat",
        {
          mensagens: historico.map(({ papel, texto: t }) => ({ papel, texto: t })),
          documento: doc ? { nome: doc.nome, texto: doc.texto } : null,
          pagina: local.pathname,
        },
        (parcial) => atualizar({ texto: parcial }),
        { sinal: controle.signal },
      );
    } catch (erro) {
      if (erro.name === "AbortError") atualizar({ interrompida: true });
      else atualizar({ erro: erro.message || "Não foi possível responder agora." });
    } finally {
      setGerando(false);
      cancelar.current = null;
    }
  };

  const escolherSugestao = async (s) => {
    if (s.anexar) return seletor.current?.click();
    if (s.contrato) {
      const doc = await usarContrato();
      if (doc) enviar(s.texto, doc);
      return;
    }
    enviar(s.texto);
  };

  const novaConversa = () => {
    cancelar.current?.abort();
    setMensagens([]);
    setDocumento(null);
    setDocNovo(false);
    setRascunho("");
    sessionStorage.removeItem(chave);
    campo.current?.focus();
  };

  const tentarDeNovo = () => {
    const ultimaPergunta = [...mensagens].reverse().find((m) => m.papel === "usuario");
    if (!ultimaPergunta) return;
    enviar(ultimaPergunta.texto, undefined, mensagens.slice(0, mensagens.lastIndexOf(ultimaPergunta)));
  };

  const soltar = (e) => {
    e.preventDefault();
    setArrastando(false);
    anexarArquivo(e.dataTransfer.files?.[0]);
  };

  const vazio = mensagens.length === 0;
  const primeiroNome = usuario.nome.split(" ")[0];

  return (
    <section
      role="dialog"
      aria-label="Assistente jurídico com IA"
      aria-hidden={!aberto}
      inert={!aberto ? true : undefined}
      onDragOver={(e) => { e.preventDefault(); if (ativa) setArrastando(true); }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setArrastando(false)}
      onDrop={soltar}
      className={cx(
        "fixed inset-0 z-[75] flex origin-bottom-right flex-col overflow-hidden bg-papel-50 transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
        "sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(42rem,calc(100dvh-8rem))] sm:w-[27rem] sm:rounded-2xl sm:shadow-elevado sm:ring-1 sm:ring-tinta-900/10",
        aberto ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-95 opacity-0",
      )}
    >
      {/* Cabeçalho */}
      <header className="textura-linhas relative flex items-center gap-3 bg-tinta-900 px-4 py-3.5 text-papel-100">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-tinta-800 ring-1 ring-bronze-500/40">
          <Sparkles className="size-5 text-bronze-300" strokeWidth={1.6} />
          {ativa && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-salvia-500 ring-2 ring-tinta-900" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="titulo-serif text-lg leading-tight font-semibold">Assistente Saavedra</p>
          <p className="truncate text-[0.7rem] tracking-wide text-bronze-300/90">Contratos · Direito brasileiro · Ajuda do sistema</p>
        </div>
        {!vazio && (
          <button onClick={novaConversa} className="flex size-9 items-center justify-center rounded-lg text-tinta-300 transition hover:bg-white/10 hover:text-white" title="Nova conversa" aria-label="Nova conversa">
            <RotateCcw className="size-4" />
          </button>
        )}
        <button onClick={aoFechar} className="flex size-9 items-center justify-center rounded-lg text-tinta-300 transition hover:bg-white/10 hover:text-white" aria-label="Fechar assistente">
          <X className="size-5" />
        </button>
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-bronze-500/50 to-transparent" />
      </header>

      {/* Conversa */}
      <div ref={lista} className="rolagem-fina relative flex-1 overflow-y-auto px-4 py-5">
        {!ativa ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-bronze-100 text-bronze-600"><AlertTriangle className="size-6" /></span>
            <p className="titulo-serif mt-4 text-xl font-semibold text-tinta-900">Assistente ainda não configurado</p>
            <p className="mt-2 text-sm leading-relaxed text-tinta-500">
              Para ligar a IA, cadastre a variável <code className="rounded bg-papel-200 px-1 text-xs">OPENAI_API_KEY</code> no serviço do backend na Render. Só a administradora vê este aviso.
            </p>
          </div>
        ) : vazio ? (
          <div className="animate-surgir">
            <p className="titulo-serif text-[1.65rem] leading-tight font-semibold text-tinta-900">Olá, {primeiroNome}.</p>
            <p className="mt-1.5 text-sm leading-relaxed text-tinta-500">
              Envie um contrato para eu ler, tire dúvidas sobre o sistema ou pergunte sobre direito contratual brasileiro.
            </p>
            <div className="mt-5 space-y-2">
              {sugestoes({ escritorio: ehEscritorio, noContrato: Boolean(contratoId) }).map((s, i) => (
                <button
                  key={s.texto}
                  onClick={() => escolherSugestao(s)}
                  disabled={lendo !== null}
                  style={{ "--i": i }}
                  className="escalonar group flex w-full items-center gap-3 rounded-xl bg-white px-3.5 py-3 text-left text-sm text-tinta-700 ring-1 ring-tinta-900/5 transition hover:-translate-y-0.5 hover:text-tinta-900 hover:shadow-card hover:ring-bronze-300 disabled:opacity-60"
                >
                  <s.icone className="size-4 shrink-0 text-bronze-500 transition group-hover:scale-110" strokeWidth={1.8} />
                  {s.texto}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="space-y-5">
            {mensagens.map((m, i) =>
              m.papel === "usuario" ? (
                <li key={m.id} className="flex animate-surgir flex-col items-end gap-1.5">
                  {m.anexo && <ChipDocumento doc={{ nome: m.anexo }} pequeno />}
                  <p className="max-w-[88%] rounded-2xl rounded-br-md bg-tinta-900 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-papel-100">{m.texto}</p>
                </li>
              ) : (
                <li key={m.id} className="flex animate-surgir gap-2.5">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-tinta-900 ring-1 ring-bronze-500/40">
                    <Sparkles className="size-3.5 text-bronze-300" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {m.texto ? <Markdown texto={m.texto} /> : !m.erro && !m.interrompida && <Digitando />}
                    {m.interrompida && <p className="mt-1 text-xs text-tinta-400 italic">Resposta interrompida.</p>}
                    {m.erro && (
                      <div className="flex items-start gap-2 rounded-lg bg-bordo-50 px-3 py-2 text-sm text-bordo-600 ring-1 ring-bordo-100">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        <span className="flex-1">{m.erro}</span>
                      </div>
                    )}
                    {!(gerando && i === mensagens.length - 1) && (m.texto || m.erro) && (
                      <div className="mt-1.5 -ml-1.5 flex items-center gap-1">
                        {m.texto && <BotaoCopiar texto={m.texto} />}
                        {i === mensagens.length - 1 && (
                          <button onClick={tentarDeNovo} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[0.7rem] text-tinta-400 transition hover:bg-papel-100 hover:text-tinta-700">
                            <RotateCcw className="size-3.5" /> Gerar de novo
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              ),
            )}
          </ol>
        )}

        {arrastando && (
          <div className="pointer-events-none absolute inset-3 flex animate-aparecer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-bronze-400 bg-papel-50/95 text-bronze-700">
            <FileText className="size-8" strokeWidth={1.5} />
            <p className="mt-2 text-sm font-medium">Solte o contrato para a IA ler</p>
            <p className="text-xs text-tinta-400">.docx, .pdf ou .txt</p>
          </div>
        )}
      </div>

      {/* Escrever */}
      {ativa && (
        <footer className="border-t border-papel-200 bg-white px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {(documento || lendo !== null || contratoId) && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {lendo !== null ? (
                <span className="inline-flex items-center gap-2 rounded-lg bg-papel-100 px-2.5 py-1.5 text-xs text-tinta-500">
                  <Loader2 className="size-3.5 animate-spin" />
                  {lendo === "contrato" ? "Lendo a minuta do contrato…" : lendo < 100 ? `Enviando arquivo… ${lendo}%` : "Lendo o documento…"}
                </span>
              ) : documento ? (
                <ChipDocumento doc={documento} aoRemover={() => { setDocumento(null); setDocNovo(false); }} />
              ) : null}
              {contratoId && lendo === null && documento?.contratoId !== contratoId && (
                <button onClick={usarContrato} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-bronze-600 ring-1 ring-bronze-300/60 transition hover:bg-bronze-100/60">
                  <FileSearch className="size-3.5" /> Usar a minuta deste contrato
                </button>
              )}
            </div>
          )}
          <form
            onSubmit={(e) => { e.preventDefault(); enviar(); }}
            className="flex items-end gap-2 rounded-xl bg-papel-50 p-1.5 ring-1 ring-tinta-900/10 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-bronze-400"
          >
            <input ref={seletor} type="file" accept={ACEITOS} className="hidden" onChange={(e) => { anexarArquivo(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" onClick={() => seletor.current?.click()} disabled={lendo !== null} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-tinta-400 transition hover:bg-papel-100 hover:text-bronze-600 disabled:opacity-50" title="Anexar contrato (.docx, .pdf, .txt)" aria-label="Anexar contrato">
              <Paperclip className="size-[1.15rem]" />
            </button>
            <textarea
              ref={campo}
              value={rascunho}
              onChange={(e) => setRascunho(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(); } }}
              rows={1}
              maxLength={8000}
              placeholder={documento ? "O que você quer saber sobre o documento?" : "Pergunte ou peça algo…"}
              className="max-h-40 min-h-9 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-sm leading-snug text-tinta-900 placeholder:text-tinta-300 focus:outline-none"
            />
            {gerando ? (
              <button type="button" onClick={() => cancelar.current?.abort()} className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-tinta-900 text-papel-100 transition hover:bg-tinta-800" aria-label="Parar resposta" title="Parar">
                <Square className="size-3.5 fill-current" />
              </button>
            ) : (
              <button type="submit" disabled={!rascunho.trim() || lendo !== null} className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-bronze-500 text-white shadow-ouro transition hover:bg-bronze-600 active:scale-95 disabled:bg-papel-300 disabled:shadow-none" aria-label="Enviar">
                <ArrowUp className="size-[1.1rem]" strokeWidth={2.2} />
              </button>
            )}
          </form>
          <p className="mt-2 text-center text-[0.65rem] leading-snug text-tinta-400">
            A IA pode cometer erros. Confira na lei e com a advogada antes de decidir.
          </p>
        </footer>
      )}
    </section>
  );
}
