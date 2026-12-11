import { Link } from "react-router-dom";
import { FilePlus2, Inbox, FolderOpen, AlertTriangle, CheckCircle2, Timer, Sparkles, ArrowRight, Clock3, FileSignature, MessageSquare, RefreshCw, Eye, Pencil, FolderInput, CircleDot, Download } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../api/cliente";
import { Botao, Cabecalho, Esqueleto, ErroCarregar, cx } from "../components/ui";
import { LinhaContrato, Prazo } from "../components/contrato/Itens";
import { STATUS, ABERTOS } from "../utils/status";
import { saudacao, primeiroNome, relativo, dataExtenso } from "../utils/formato";

const ICONE_EVENTO = { CRIADO: Inbox, STATUS: CircleDot, VERSAO: RefreshCw, FINAL: FileSignature, MENSAGEM: MessageSquare, VISTO: Eye, EDICAO: Pencil, MOVIDO: FolderInput };

const Indicador = ({ icone: Icone, rotulo, valor, detalhe, tom = "tinta", para, i }) => {
  const tons = {
    tinta: "bg-tinta-900 text-bronze-300",
    bronze: "bg-bronze-100 text-bronze-600",
    bordo: "bg-bordo-50 text-bordo-500",
    salvia: "bg-salvia-50 text-salvia-600",
  };
  const conteudo = (
    <>
      <div className="flex items-start justify-between">
        <span className={cx("flex size-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6", tons[tom])}>
          <Icone className="size-5" strokeWidth={1.7} />
        </span>
        {para && <ArrowRight className="size-4 -translate-x-1 text-tinta-300 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />}
      </div>
      <p className="titulo-serif mt-4 text-4xl leading-none font-semibold text-tinta-900 tabular-nums">{valor}</p>
      <p className="mt-1.5 text-sm font-medium text-tinta-700">{rotulo}</p>
      {detalhe && <p className="mt-0.5 text-xs text-tinta-400">{detalhe}</p>}
    </>
  );
  const classe = "cartao escalonar group block p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevado";
  return para ? <Link to={para} className={classe} style={{ "--i": i }}>{conteudo}</Link> : <div className={classe} style={{ "--i": i }}>{conteudo}</div>;
};

// Faixa com a distribuição dos contratos em aberto por status.
const Funil = ({ status }) => {
  const total = ABERTOS.reduce((s, k) => s + (status[k] || 0), 0);
  return (
    <div className="cartao escalonar p-5" style={{ "--i": 5 }}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="titulo-serif text-xl font-semibold">Contratos em andamento</h2>
        <span className="text-xs text-tinta-400">{total} em aberto</span>
      </div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-papel-200">
        {total > 0 &&
          ABERTOS.map((k) => (status[k] ? <div key={k} className={cx("h-full transition-all duration-700", STATUS[k].ponto)} style={{ width: `${(status[k] / total) * 100}%` }} /> : null))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ABERTOS.map((k) => (
          <Link key={k} to={`/contratos?status=${k}`} className="group rounded-lg px-3 py-2 transition hover:bg-papel-50">
            <span className="flex items-center gap-2 text-xs text-tinta-500">
              <span className={cx("size-2 rounded-full", STATUS[k].ponto)} /> {STATUS[k].rotulo}
            </span>
            <span className="titulo-serif mt-0.5 block text-2xl font-semibold text-tinta-900 group-hover:text-bronze-700">{status[k] || 0}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

const Atividade = ({ itens }) => (
  <div className="cartao escalonar p-5" style={{ "--i": 8 }}>
    <h2 className="titulo-serif mb-4 text-xl font-semibold">Atividade recente</h2>
    {itens.length === 0 ? (
      <p className="py-6 text-center text-sm text-tinta-400">Nada por aqui ainda.</p>
    ) : (
      <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-papel-300">
        {itens.map((e) => {
          const Icone = ICONE_EVENTO[e.tipo] || CircleDot;
          return (
            <li key={e.id} className="relative flex gap-3">
              <span className={cx("relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white", e.tipo === "FINAL" ? "bg-salvia-50 text-salvia-600" : e.tipo === "CRIADO" ? "bg-bronze-100 text-bronze-600" : "bg-papel-100 text-tinta-500")}>
                <Icone className="size-3.5" />
              </span>
              <div className="min-w-0 pt-1">
                <p className="text-sm leading-snug text-tinta-800">{e.descricao}</p>
                <p className="mt-0.5 truncate text-xs text-tinta-400">
                  {e.Contrato && <Link to={`/contratos/${e.Contrato.id}`} className="text-tinta-500 hover:text-bronze-700">{e.Contrato.titulo}</Link>}
                  {e.usuario && ` · ${e.usuario.nome}`} · {relativo(e.createdAt)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    )}
  </div>
);

const Lista = ({ titulo, icone: Icone, itens, vazio, link, i, aoBaixar, destaque }) => (
  <div className={cx("cartao escalonar overflow-hidden", destaque)} style={{ "--i": i }}>
    <div className="flex items-center justify-between border-b border-papel-200 px-5 py-4">
      <h2 className="titulo-serif flex items-center gap-2 text-xl font-semibold">
        {Icone && <Icone className="size-4.5 text-bronze-500" />} {titulo}
      </h2>
      {link && <Link to={link} className="text-xs font-medium text-bronze-600 hover:text-bronze-700">Ver todos →</Link>}
    </div>
    {itens.length === 0 ? <p className="px-5 py-10 text-center text-sm text-tinta-400">{vazio}</p> : <div className="divide-y divide-papel-100">{itens.map((c, k) => <LinhaContrato key={c.id} c={c} i={k} aoBaixar={aoBaixar} />)}</div>}
  </div>
);

const Carregando = () => (
  <div className="space-y-6">
    <Esqueleto className="h-12 w-80" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-36" />)}</div>
    <Esqueleto className="h-40" />
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><Esqueleto className="h-80" /><Esqueleto className="h-80" /></div>
  </div>
);

export default function Painel() {
  const { usuario, ehEscritorio } = useAuth();
  const toast = useToast();
  const { dados, erro, carregando, recarregar } = useApi("/painel");
  const baixar = (c) => api.baixar(c.finalArquivoId).catch((e) => toast.erro("Não foi possível baixar", e.message));

  if (carregando) return <Carregando />;
  if (erro) return <ErroCarregar erro={erro} tentar={recarregar} />;
  const { status, totais, novos, recentes, prazos, atividade } = dados;
  const hoje = dataExtenso(new Date().toISOString());

  if (ehEscritorio) {
    return (
      <>
        <Cabecalho
          sobretitulo={hoje}
          titulo={`${saudacao()}, ${usuario.nome.match(/^dra?\.?\s/i) ? usuario.nome.split(" ").slice(0, 2).join(" ") : primeiroNome(usuario.nome)}.`}
          descricao={totais.novos ? `${totais.novos} minuta${totais.novos > 1 ? "s chegaram" : " chegou"} e ainda não ${totais.novos > 1 ? "foram abertas" : "foi aberta"}.` : "Nenhuma minuta nova aguardando abertura."}
          acoes={<Link to="/novo"><Botao icone={FilePlus2}>Novo contrato</Botao></Link>}
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Indicador i={0} icone={Inbox} tom="tinta" rotulo="Novos para abrir" valor={totais.novos} detalhe="Chegaram e ainda não foram vistos" para="/contratos?novos=true" />
          <Indicador i={1} icone={AlertTriangle} tom="bordo" rotulo="Urgentes em aberto" valor={totais.urgentes} detalhe="Marcados como urgentes" para="/contratos?prioridade=URGENTE" />
          <Indicador i={2} icone={CheckCircle2} tom="salvia" rotulo="Finalizados no mês" valor={totais.finalizadosMes} detalhe="Minutas assinadas entregues" para="/contratos?status=FINALIZADO" />
          <Indicador i={3} icone={Timer} tom="bronze" rotulo="Tempo médio" valor={totais.tempoMedioDias === null ? "—" : totais.tempoMedioDias < 1 ? "<1d" : `${String(totais.tempoMedioDias).replace(".", ",")}d`} detalhe="Do recebimento à minuta final" />
        </div>
        <div className="mt-6"><Funil status={status} /></div>
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            {novos.length > 0 && <Lista i={6} titulo="Chegaram agora" icone={Sparkles} itens={novos} destaque="ring-1 ring-bronze-300" link="/contratos?novos=true" />}
            <Lista i={7} titulo="Movimentação recente" itens={recentes} vazio="Nenhum contrato ainda. Assim que um integrante enviar uma minuta, ela aparece aqui." link="/contratos" />
          </div>
          <div className="space-y-6">
            {prazos.length > 0 && (
              <div className="cartao escalonar p-5" style={{ "--i": 7 }}>
                <h2 className="titulo-serif mb-3 flex items-center gap-2 text-xl font-semibold"><Clock3 className="size-4.5 text-bronze-500" /> Prazos próximos</h2>
                <ul className="divide-y divide-papel-100">
                  {prazos.map((c) => (
                    <li key={c.id}>
                      <Link to={`/contratos/${c.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-bronze-700">
                        <span className="min-w-0 truncate text-sm">{c.titulo}</span>
                        <Prazo iso={c.prazoDesejado} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Atividade itens={atividade} />
          </div>
        </div>
      </>
    );
  }

  // ---------------------------------------------------------------- integrante
  const ajustes = recentes.filter((c) => c.status === "AJUSTES");
  const finais = recentes.filter((c) => c.status === "FINALIZADO");
  return (
    <>
      <section className="textura-linhas relative mb-7 animate-surgir overflow-hidden rounded-2xl bg-tinta-900 px-6 py-8 text-papel-100 sm:px-10 sm:py-10">
        <div className="absolute -top-24 -right-16 size-72 rounded-full bg-bronze-500/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-bronze-400 uppercase">{hoje}</p>
            <h1 className="titulo-serif mt-2 text-4xl font-semibold md:text-5xl">{saudacao()}, {primeiroNome(usuario.nome)}.</h1>
            <p className="mt-2 max-w-lg text-sm text-tinta-300">Acompanhe aqui o andamento dos seus contratos e baixe as minutas finais assinadas assim que ficarem prontas.</p>
          </div>
          <Link to="/novo"><Botao variante="ouro" tamanho="lg" icone={FilePlus2}>Enviar nova minuta</Botao></Link>
        </div>
        <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {["RECEBIDO", "EM_ANALISE", "ASSINATURA", "FINALIZADO"].map((k, i) => (
            <Link key={k} to={`/contratos?status=${k}`} className="escalonar rounded-xl bg-white/[0.05] px-4 py-3 ring-1 ring-white/10 transition hover:bg-white/[0.09]" style={{ "--i": i + 2 }}>
              <span className="flex items-center gap-2 text-xs text-tinta-300"><span className={cx("size-1.5 rounded-full", STATUS[k].ponto)} />{STATUS[k].rotulo}</span>
              <span className="titulo-serif mt-1 block text-3xl font-semibold">{status[k] || 0}</span>
            </Link>
          ))}
        </div>
      </section>

      {ajustes.length > 0 && (
        <div className="mb-6"><Lista i={1} titulo="O escritório aguarda você" icone={AlertTriangle} itens={ajustes} destaque="ring-1 ring-bordo-100" /></div>
      )}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {finais.length > 0 && <Lista i={2} titulo="Prontos para baixar" icone={Download} itens={finais} aoBaixar={baixar} destaque="ring-1 ring-salvia-100" />}
          <Lista i={3} titulo="Meus contratos" icone={FolderOpen} itens={recentes} vazio="Você ainda não enviou nenhuma minuta. Clique em “Enviar nova minuta” para começar." link="/contratos" aoBaixar={baixar} />
        </div>
        <Atividade itens={atividade} />
      </div>
    </>
  );
}
