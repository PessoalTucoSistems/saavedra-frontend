import { Link } from "react-router-dom";
import { ChevronRight, Clock3, Folder, Download, FileText } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { StatusSelo, Urgente, cx } from "../ui";
import { ETAPAS, indiceEtapa, STATUS } from "../../utils/status";
import { relativo, prazoTexto, diasAte, data } from "../../utils/formato";
import { prefetch } from "../../hooks/useApi";

// Régua compacta de progresso (4 pontos).
export const MiniEtapas = ({ status }) => {
  const i = indiceEtapa(status);
  const cancelado = status === "CANCELADO";
  return (
    <div className="flex items-center gap-1" aria-label={STATUS[status]?.rotulo}>
      {ETAPAS.map((e, k) => (
        <span
          key={e}
          className={cx(
            "h-1 rounded-full transition-all duration-500",
            k === i ? "w-6" : "w-3",
            cancelado ? "bg-tinta-200" : k < i ? "bg-bronze-400" : k === i ? (status === "FINALIZADO" ? "bg-salvia-500" : status === "AJUSTES" ? "bg-bordo-500" : "bg-bronze-500") : "bg-papel-300",
          )}
        />
      ))}
    </div>
  );
};

export const Prazo = ({ iso, finalizado }) => {
  if (!iso || finalizado) return null;
  const d = diasAte(iso);
  return (
    <span className={cx("inline-flex items-center gap-1 text-xs", d < 0 ? "font-medium text-bordo-500" : d <= 2 ? "text-bronze-700" : "text-tinta-400")} title={`Prazo desejado: ${data(iso)}`}>
      <Clock3 className="size-3.5" /> {prazoTexto(iso)}
    </span>
  );
};

// Linha de contrato usada em listas (painel, pastas, busca).
export const LinhaContrato = ({ c, i = 0, mostrarPasta = true, aoBaixar }) => {
  const { ehEscritorio } = useAuth();
  const encerrado = ["FINALIZADO", "CANCELADO"].includes(c.status);
  return (
    <Link
      to={`/contratos/${c.id}`}
      onMouseEnter={() => prefetch(`/contratos/${c.id}`)}
      style={{ "--i": i }}
      className="escalonar group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-papel-50 sm:px-5"
    >
      <div className="relative hidden sm:block">
        <div className={cx("flex size-10 items-center justify-center rounded-lg font-serif text-sm font-semibold", c.status === "FINALIZADO" ? "bg-salvia-50 text-salvia-600" : "bg-papel-100 text-tinta-600")}>
          {/* Nº da versão só para o escritório (revisões ocultas não podem vazar para o cliente). */}
          {ehEscritorio ? `v${c.versaoAtual || 1}` : <FileText className="size-4.5" strokeWidth={1.6} />}
        </div>
        {c.vistoEm === null && <span className="absolute -top-1 -right-1 size-2.5 animate-pulso rounded-full bg-bronze-500 ring-2 ring-white" title="Ainda não aberto pelo escritório" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-medium text-tinta-900 group-hover:text-bronze-700">{c.titulo}</p>
          {c.prioridade === "URGENTE" && !encerrado && <Urgente />}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-tinta-400">
          <span className="font-mono text-[0.7rem] text-tinta-500">{c.codigo}</span>
          {mostrarPasta && c.pasta && (
            <span className="inline-flex items-center gap-1"><Folder className="size-3.5" /> {c.pasta.nome}</span>
          )}
          {c.solicitante && <span className="hidden md:inline">por {c.solicitante.nome}</span>}
          <span>{relativo(c.ultimaAtividadeEm)}</span>
          <Prazo iso={c.prazoDesejado} finalizado={encerrado} />
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2 max-sm:max-w-[7.5rem]">
        <StatusSelo status={c.status} />
        <MiniEtapas status={c.status} />
      </div>
      {aoBaixar && c.finalArquivoId ? (
        <button
          onClick={(e) => { e.preventDefault(); aoBaixar(c); }}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-salvia-50 text-salvia-600 transition hover:bg-salvia-500 hover:text-white"
          title="Baixar minuta final"
        >
          <Download className="size-4" />
        </button>
      ) : (
        <ChevronRight className="size-4 shrink-0 text-tinta-300 transition-transform group-hover:translate-x-0.5 group-hover:text-bronze-500" />
      )}
    </Link>
  );
};
