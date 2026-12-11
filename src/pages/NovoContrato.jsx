import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, FolderPlus, ArrowLeft, ArrowRight, Send, FileText, Folder, User2, CalendarClock, Flame } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { useApi, invalidarCache } from "../hooks/useApi";
import { api } from "../api/cliente";
import { Botao, Campo, AreaTexto, Selecao, SoltarArquivo, BarraProgresso, Esqueleto, PastaIcone, Monograma, Vazio, cx } from "../components/ui";
import { montarArvore, opcoesPastas } from "../components/contrato/Pastas";
import { valorCampo, bytes, data } from "../utils/formato";

const PASSOS = ["Pasta", "Minuta", "Informações", "Revisão"];

const Passos = ({ atual }) => (
  <ol className="mb-8 flex items-center">
    {PASSOS.map((p, i) => (
      <li key={p} className={cx("flex items-center", i < PASSOS.length - 1 && "flex-1")}>
        <div className="flex items-center gap-2.5">
          <span
            className={cx(
              "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all duration-500",
              i < atual ? "bg-bronze-500 text-white" : i === atual ? "bg-tinta-900 text-bronze-300 ring-4 ring-bronze-200" : "bg-papel-200 text-tinta-400",
            )}
          >
            {i < atual ? <Check className="size-4" /> : i + 1}
          </span>
          <span className={cx("hidden text-sm font-medium sm:block", i <= atual ? "text-tinta-900" : "text-tinta-400")}>{p}</span>
        </div>
        {i < PASSOS.length - 1 && (
          <div className="mx-3 h-px flex-1 overflow-hidden bg-papel-300">
            <div className={cx("h-full bg-bronze-500 transition-all duration-700", i < atual ? "w-full" : "w-0")} />
          </div>
        )}
      </li>
    ))}
  </ol>
);

// Campo dinâmico do formulário configurado pela advogada.
const CampoDinamico = ({ campo, valor, aoMudar }) => {
  const comum = { rotulo: campo.rotulo, obrigatorio: campo.obrigatorio, ajuda: campo.ajuda, value: valor ?? "", onChange: (e) => aoMudar(e.target.value) };
  if (campo.tipo === "texto_longo") return <AreaTexto {...comum} className="sm:col-span-2" rows={3} />;
  if (campo.tipo === "selecao")
    return (
      <Selecao {...comum}>
        <option value="">Selecione…</option>
        {campo.opcoes.map((o) => <option key={o}>{o}</option>)}
      </Selecao>
    );
  if (campo.tipo === "data") return <Campo {...comum} type="date" />;
  if (campo.tipo === "moeda") return <Campo {...comum} type="number" min="0" step="0.01" inputMode="decimal" placeholder="0,00" />;
  if (campo.tipo === "numero") return <Campo {...comum} type="number" inputMode="decimal" />;
  if (campo.tipo === "documento") return <Campo {...comum} inputMode="numeric" placeholder="000.000.000-00 ou 00.000.000/0000-00" maxLength={20} />;
  return <Campo {...comum} maxLength={500} />;
};

const Enviado = ({ contrato }) => (
  <div className="mx-auto max-w-lg py-10 text-center">
    <div className="relative mx-auto mb-8 flex size-36 items-center justify-center">
      <div className="absolute inset-0 animate-ping rounded-full bg-bronze-200/50 [animation-iteration-count:2]" />
      <div className="relative flex size-36 animate-selo items-center justify-center rounded-full border-[3px] border-double border-bronze-500 bg-papel-50 text-bronze-600 shadow-ouro">
        <div className="text-center">
          <Monograma className="mx-auto size-10" claro />
          <p className="mt-1 text-[0.6rem] font-semibold tracking-[0.25em] uppercase">Recebido</p>
        </div>
      </div>
    </div>
    <h1 className="titulo-serif animate-surgir text-4xl font-semibold text-tinta-900 [animation-delay:500ms]">Minuta enviada!</h1>
    <p className="mt-3 animate-surgir text-sm text-tinta-500 [animation-delay:650ms]">
      O contrato <strong className="font-mono text-tinta-700">{contrato.codigo}</strong> chegou ao escritório e a advogada já foi avisada. Você receberá um aviso a cada mudança de status.
    </p>
    <div className="mt-8 flex animate-surgir flex-col justify-center gap-2 sm:flex-row [animation-delay:800ms]">
      <Link to={`/contratos/${contrato.id}`}><Botao className="w-full">Acompanhar contrato</Botao></Link>
      <Link to="/"><Botao variante="secundario" className="w-full">Voltar ao painel</Botao></Link>
    </div>
  </div>
);

export default function NovoContrato() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const toast = useToast();
  const { ehEscritorio } = useAuth();
  const { dados: listaPastas } = useApi("/pastas");
  const { dados: campos } = useApi("/campos");
  const arvore = useMemo(() => montarArvore(listaPastas || []), [listaPastas]);

  const [passo, setPasso] = useState(0);
  const [raizId, setRaizId] = useState(null);
  const [pastaId, setPastaId] = useState(null);
  const [novoCliente, setNovoCliente] = useState("");
  const [criandoCliente, setCriandoCliente] = useState(false);
  const [arquivo, setArquivo] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [respostas, setRespostas] = useState({});
  const [prazo, setPrazo] = useState("");
  const [urgente, setUrgente] = useState(false);
  const [observacao, setObservacao] = useState("");
  const [progresso, setProgresso] = useState(null);
  const [enviado, setEnviado] = useState(null);

  // Pré-seleção vinda da pasta aberta (?pasta=id) ou da única pasta do integrante.
  useEffect(() => {
    if (!listaPastas || raizId) return;
    const sugerida = arvore.porId.get(Number(params.get("pasta")));
    if (sugerida) {
      let raiz = sugerida;
      while (raiz.parentId) raiz = arvore.porId.get(raiz.parentId);
      setRaizId(raiz.id);
      if (sugerida.id !== raiz.id) setPastaId(sugerida.id);
    } else if (arvore.raizes.length === 1) {
      setRaizId(arvore.raizes[0].id);
    }
  }, [listaPastas, arvore, params, raizId]);

  const raiz = raizId ? arvore.porId.get(raizId) : null;
  const opcoes = raiz ? opcoesPastas(raiz.filhas) : [];
  const pastaEscolhida = pastaId ? arvore.porId.get(pastaId) : null;

  const nomeArquivoParaTitulo = (f) => f.name.replace(/\.(docx?|DOCX?)$/, "").replace(/[_]+/g, " ").trim();
  const escolherArquivo = (f) => {
    const ext = f.name.toLowerCase().split(".").pop();
    if (!["docx", "doc"].includes(ext)) return toast.erro("Formato não aceito", "Envie a minuta em Word (.docx).");
    if (f.size > 20 * 1024 * 1024) return toast.erro("Arquivo muito grande", "O limite é 20 MB.");
    setArquivo(f);
    if (!titulo) setTitulo(nomeArquivoParaTitulo(f));
  };

  const validarPasso = () => {
    if (passo === 0) {
      if (!raiz) return "Escolha a pasta do integrante.";
      if (criandoCliente ? novoCliente.trim().length < 2 : !pastaId && !ehEscritorio) return "Escolha o cliente ou crie uma pasta nova.";
    }
    if (passo === 1) {
      if (!arquivo) return "Anexe a minuta em Word.";
      if (titulo.trim().length < 3) return "Dê um título ao contrato.";
    }
    if (passo === 2) {
      const faltando = (campos || []).find((c) => c.obrigatorio && !String(respostas[c.chave] ?? "").trim());
      if (faltando) return `Preencha o campo "${faltando.rotulo}".`;
    }
    return null;
  };

  const avancar = () => {
    const erro = validarPasso();
    if (erro) return toast.erro(erro);
    setPasso((p) => p + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const enviar = async () => {
    const f = new FormData();
    f.append("arquivo", arquivo, arquivo.name);
    f.append(
      "dados",
      JSON.stringify({
        titulo: titulo.trim(),
        ...(criandoCliente ? { novaPasta: { parentId: raiz.id, nome: novoCliente.trim() } } : { pastaId: pastaId || raiz.id }),
        prioridade: urgente ? "URGENTE" : "NORMAL",
        prazoDesejado: prazo || null,
        respostas,
        observacao: observacao.trim() || null,
      }),
    );
    setProgresso(0);
    try {
      const c = await api.enviar("POST", "/contratos", f, setProgresso);
      invalidarCache("/");
      setEnviado(c);
    } catch (err) {
      toast.erro("Não foi possível enviar", err.message);
      setProgresso(null);
    }
  };

  if (enviado) return <Enviado contrato={enviado} />;
  if (!listaPastas || !campos) return <div className="mx-auto max-w-3xl space-y-4"><Esqueleto className="h-12 w-72" /><Esqueleto className="h-80" /></div>;
  if (!arvore.raizes.length)
    return <Vazio icone={Folder} titulo="Nenhuma pasta disponível" texto={ehEscritorio ? "Cadastre um integrante (a pasta dele é criada automaticamente) ou crie uma pasta em Contratos." : "Peça ao escritório para liberar sua pasta."} acao={<Link to={ehEscritorio ? "/equipe" : "/"}><Botao variante="secundario">{ehEscritorio ? "Cadastrar integrante" : "Voltar"}</Botao></Link>} />;

  const camposPreenchidos = (campos || []).filter((c) => String(respostas[c.chave] ?? "").trim());

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7 animate-surgir">
        <p className="mb-1 text-[0.7rem] font-semibold tracking-[0.25em] text-bronze-600 uppercase">{ehEscritorio ? "Novo contrato" : "Enviar minuta"}</p>
        <h1 className="titulo-serif text-[2.1rem] leading-tight font-semibold text-tinta-900 md:text-[2.5rem]">Envie a minuta para revisão</h1>
        <p className="mt-1 text-sm text-tinta-500">Anexe o arquivo em Word editável e preencha as informações. A advogada é avisada na hora.</p>
      </div>

      <Passos atual={passo} />

      <div key={passo} className="cartao animate-surgir p-5 sm:p-8">
        {passo === 0 && (
          <div className="space-y-6">
            {arvore.raizes.length > 1 && (
              <div>
                <p className="mb-3 text-sm font-medium text-tinta-700">Pasta do integrante</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {arvore.raizes.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => { setRaizId(r.id); setPastaId(null); setCriandoCliente(false); }}
                      className={cx("flex items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 transition", raizId === r.id ? "bg-tinta-900 text-white ring-tinta-900" : "bg-white ring-papel-300 hover:ring-bronze-400")}
                    >
                      <User2 className={cx("size-4", raizId === r.id ? "text-bronze-300" : "text-tinta-400")} />
                      <span className="truncate text-sm font-medium">{r.nome}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {raiz && (
              <div>
                <p className="mb-1 text-sm font-medium text-tinta-700">Cliente</p>
                <p className="mb-3 text-xs text-tinta-400">Em qual pasta de cliente dentro de “{raiz.nome}” este contrato será guardado?</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {opcoes.map((o) => (
                    <button
                      key={o.id}
                      onClick={() => { setPastaId(o.id); setCriandoCliente(false); }}
                      className={cx("group flex items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 transition", pastaId === o.id && !criandoCliente ? "bg-bronze-100/60 ring-2 ring-bronze-500" : "bg-white ring-papel-300 hover:ring-bronze-400")}
                      style={{ marginLeft: o.nivel ? `${o.nivel * 12}px` : undefined }}
                    >
                      <PastaIcone className="size-8 shrink-0" />
                      <span className="truncate text-sm font-medium text-tinta-800">{o.nome}</span>
                      {pastaId === o.id && !criandoCliente && <Check className="ml-auto size-4 text-bronze-600" />}
                    </button>
                  ))}
                  <button
                    onClick={() => { setCriandoCliente(true); setPastaId(null); }}
                    className={cx("flex items-center gap-3 rounded-xl border-2 border-dashed px-4 py-3 text-left transition", criandoCliente ? "border-bronze-500 bg-bronze-100/40" : "border-papel-300 hover:border-bronze-400")}
                  >
                    <FolderPlus className="size-5 text-bronze-500" />
                    <span className="text-sm font-medium text-tinta-700">Novo cliente</span>
                  </button>
                </div>
                {criandoCliente && (
                  <Campo className="mt-4 animate-aparecer" rotulo="Nome do cliente" ajuda="Uma pasta com este nome será criada e guardará o histórico dos contratos." value={novoCliente} onChange={(e) => setNovoCliente(e.target.value)} placeholder="Ex.: Roberto Micai" maxLength={120} autoFocus />
                )}
                {ehEscritorio && !criandoCliente && !pastaId && <p className="mt-3 text-xs text-tinta-400">Sem cliente escolhido, o contrato fica direto na pasta “{raiz.nome}”.</p>}
              </div>
            )}
          </div>
        )}

        {passo === 1 && (
          <div className="space-y-6">
            <SoltarArquivo arquivo={arquivo} aoEscolher={escolherArquivo} />
            <Campo rotulo="Título do contrato" obrigatorio value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Prestação de serviços – Cristina Penassi" maxLength={200} ajuda="Como o contrato aparecerá nas listas e nos avisos." />
          </div>
        )}

        {passo === 2 && (
          <div className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              {campos.map((c) => <CampoDinamico key={c.id} campo={c} valor={respostas[c.chave]} aoMudar={(v) => setRespostas((r) => ({ ...r, [c.chave]: v }))} />)}
            </div>
            <div className="filete" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo rotulo="Prazo desejado para retorno" type="date" icone={CalendarClock} value={prazo} min={new Date().toLocaleDateString("en-CA")} onChange={(e) => setPrazo(e.target.value)} />
              <div>
                <p className="mb-1.5 text-[0.8rem] font-medium text-tinta-700">Prioridade</p>
                <button
                  type="button"
                  onClick={() => setUrgente((u) => !u)}
                  className={cx("flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm ring-1 transition", urgente ? "bg-bordo-50 text-bordo-600 ring-bordo-500" : "bg-white text-tinta-600 ring-tinta-200 hover:ring-tinta-300")}
                >
                  <Flame className={cx("size-4 transition-transform", urgente && "scale-125")} /> {urgente ? "Urgente" : "Normal (clique para marcar urgente)"}
                </button>
              </div>
            </div>
            <AreaTexto rotulo="Mensagem para a advogada" value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Contexto, dúvidas ou pontos que precisam de atenção…" rows={3} maxLength={3000} />
          </div>
        )}

        {passo === 3 && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 rounded-xl bg-papel-50 p-4 ring-1 ring-papel-200">
              <span className="flex size-12 items-center justify-center rounded-lg bg-sky-50 text-sky-700"><FileText className="size-6" strokeWidth={1.6} /></span>
              <div className="min-w-0">
                <p className="truncate font-medium text-tinta-900">{titulo}</p>
                <p className="truncate text-xs text-tinta-500">{arquivo.name} · {bytes(arquivo.size)}</p>
              </div>
            </div>
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-tinta-400">Pasta</dt>
                <dd className="mt-0.5 font-medium text-tinta-800">{raiz.nome} › {criandoCliente ? `${novoCliente} (nova)` : pastaEscolhida?.nome || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-tinta-400">Prazo e prioridade</dt>
                <dd className="mt-0.5 font-medium text-tinta-800">{prazo ? data(prazo) : "Sem prazo"} · {urgente ? <span className="text-bordo-500">Urgente</span> : "Normal"}</dd>
              </div>
              {camposPreenchidos.map((c) => (
                <div key={c.id} className={c.tipo === "texto_longo" ? "sm:col-span-2" : ""}>
                  <dt className="text-xs text-tinta-400">{c.rotulo}</dt>
                  <dd className="mt-0.5 whitespace-pre-line text-tinta-800">{valorCampo({ ...c, valor: respostas[c.chave] })}</dd>
                </div>
              ))}
            </dl>
            {progresso !== null && (
              <div className="animate-aparecer space-y-2">
                <BarraProgresso valor={progresso} />
                <p className="text-xs text-tinta-500">{progresso < 100 ? `Enviando… ${progresso}%` : "Processando a minuta…"}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Botao variante="fantasma" icone={ArrowLeft} onClick={() => (passo ? setPasso(passo - 1) : navegar(-1))} disabled={progresso !== null}>
          {passo ? "Voltar" : "Cancelar"}
        </Botao>
        {passo < 3 ? (
          <Botao onClick={avancar} className="group">
            Continuar <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Botao>
        ) : (
          <Botao variante="ouro" tamanho="lg" icone={Send} onClick={enviar} carregando={progresso !== null}>Enviar para revisão</Botao>
        )}
      </div>
    </div>
  );
}
