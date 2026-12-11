import { useEffect, useMemo, useState } from "react";
import { GitCompareArrows, Plus, Minus, PenLine, Hash, Equal, Columns2, Rows3 } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Selecao, Interruptor, Esqueleto, cx } from "../ui";
import { data } from "../../utils/formato";

const TIPOS = {
  alterada: { rotulo: "Alterada", icone: PenLine, cor: "bg-bronze-100 text-bronze-700", borda: "border-l-bronze-500" },
  incluida: { rotulo: "Incluída", icone: Plus, cor: "bg-salvia-50 text-salvia-700", borda: "border-l-salvia-500" },
  removida: { rotulo: "Removida", icone: Minus, cor: "bg-bordo-50 text-bordo-600", borda: "border-l-bordo-500" },
  renumerada: { rotulo: "Renumerada", icone: Hash, cor: "bg-sky-50 text-sky-800", borda: "border-l-sky-400" },
  igual: { rotulo: "Sem alteração", icone: Equal, cor: "bg-papel-100 text-tinta-500", borda: "border-l-papel-300" },
};

// O título já aparece no cabeçalho do cartão: não repete a 1ª linha.
const Paragrafos = ({ texto, titulo, className }) => {
  const linhas = String(texto || "").split("\n");
  const corpo = linhas[0]?.trim() === titulo?.trim() && linhas.length > 1 ? linhas.slice(1) : linhas;
  return (
    <div className={cx("space-y-2", className)}>
      {corpo.map((p, i) => <p key={i}>{p}</p>)}
    </div>
  );
};

// Texto com marcações de inclusão/exclusão palavra a palavra.
const Marcado = ({ partes, lado }) => (
  <div className="whitespace-pre-wrap">
    {partes.map((p, i) => {
      if (p.tipo === "=") return <span key={i}>{p.valor}</span>;
      if (p.tipo === "+") return lado === "antes" ? null : <ins key={i} className="ins">{p.valor}</ins>;
      return lado === "depois" ? null : <del key={i} className="del">{p.valor}</del>;
    })}
  </div>
);

const Clausula = ({ item, ladoALado, i }) => {
  const t = TIPOS[item.tipo];
  const [aberta, setAberta] = useState(item.tipo !== "igual");
  return (
    <article style={{ "--i": Math.min(i, 12) }} className={cx("escalonar overflow-hidden rounded-xl border-l-4 bg-white shadow-card", t.borda)}>
      <button onClick={() => setAberta((a) => !a)} className="flex w-full items-start gap-3 px-4 py-3 text-left sm:px-5">
        <span className={cx("mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold tracking-wide uppercase", t.cor)}>
          <t.icone className="size-3" /> {t.rotulo}
        </span>
        <span className="min-w-0 flex-1">
          <span className="titulo-serif block text-[1.05rem] leading-snug font-semibold text-tinta-900">{item.titulo}</span>
          {item.tituloAntes && item.tituloAntes !== item.titulo && <span className="mt-0.5 block text-xs text-tinta-400">antes: {item.tituloAntes}</span>}
        </span>
      </button>
      {aberta && (
        <div className="animate-aparecer border-t border-papel-100 px-4 py-4 font-serif text-[1.02rem] leading-relaxed text-tinta-800 sm:px-5">
          {item.tipo === "alterada" &&
            (ladoALado ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg bg-bordo-50/40 p-3">
                  <p className="mb-2 font-sans text-[0.65rem] font-semibold tracking-widest text-bordo-500 uppercase">Antes</p>
                  <Marcado partes={item.partes} lado="antes" />
                </div>
                <div className="rounded-lg bg-salvia-50/50 p-3">
                  <p className="mb-2 font-sans text-[0.65rem] font-semibold tracking-widest text-salvia-600 uppercase">Depois</p>
                  <Marcado partes={item.partes} lado="depois" />
                </div>
              </div>
            ) : (
              <Marcado partes={item.partes} />
            ))}
          {item.tipo === "incluida" && <Paragrafos texto={item.depois} titulo={item.titulo} className="text-salvia-700" />}
          {item.tipo === "removida" && <Paragrafos texto={item.antes} titulo={item.titulo} className="text-bordo-600 line-through decoration-bordo-300" />}
          {item.tipo === "renumerada" && (
            <>
              <p className="mb-2 font-sans text-xs text-sky-800">Conteúdo idêntico; apenas a numeração mudou por causa de inclusões ou remoções anteriores.</p>
              <Paragrafos texto={item.depois} titulo={item.titulo} className="text-tinta-600" />
            </>
          )}
          {item.tipo === "igual" && <Paragrafos texto={item.depois} titulo={item.titulo} className="text-tinta-500" />}
        </div>
      )}
    </article>
  );
};

export const Comparador = ({ contratoId, versoes, inicial }) => {
  const comparaveis = versoes.filter((v) => v.comparavel);
  const [de, setDe] = useState(inicial?.de || comparaveis[1]?.id);
  const [para, setPara] = useState(inicial?.para || comparaveis[0]?.id);
  const [soAlteracoes, setSoAlteracoes] = useState(true);
  const [ladoALado, setLadoALado] = useState(false);

  useEffect(() => {
    if (inicial) { setDe(inicial.de); setPara(inicial.para); }
  }, [inicial]);

  const { dados, erro, carregando } = useApi(de && para && de !== para ? `/contratos/${contratoId}/comparar?de=${de}&para=${para}` : null, { frescorMs: 60_000 });
  const itens = useMemo(() => (dados ? dados.itens.filter((i) => !soAlteracoes || i.tipo !== "igual") : []), [dados, soAlteracoes]);

  if (comparaveis.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-papel-300 bg-white/60 px-6 py-10 text-center">
        <GitCompareArrows className="mx-auto mb-3 size-8 text-bronze-400" strokeWidth={1.5} />
        <p className="titulo-serif text-xl font-semibold text-tinta-900">Histórico de cláusulas</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-tinta-500">Assim que houver uma segunda versão em .docx, o sistema mostra aqui, cláusula por cláusula, o que foi incluído, alterado ou removido.</p>
      </div>
    );
  }

  const rotulo = (v) => `v${v.numero} · ${v.origem === "ESCRITORIO" ? "Escritório" : "Cliente"} · ${data(v.createdAt)}`;

  return (
    <section>
      <div className="mb-4 flex flex-col gap-3 rounded-xl bg-white p-4 shadow-card lg:flex-row lg:items-end">
        <Selecao className="flex-1" rotulo="Comparar a versão" value={de || ""} onChange={(e) => setDe(Number(e.target.value))}>
          {comparaveis.map((v) => <option key={v.id} value={v.id}>{rotulo(v)}</option>)}
        </Selecao>
        <GitCompareArrows className="mx-auto hidden size-5 shrink-0 text-bronze-500 lg:mb-3 lg:block" />
        <Selecao className="flex-1" rotulo="com a versão" value={para || ""} onChange={(e) => setPara(Number(e.target.value))}>
          {comparaveis.map((v) => <option key={v.id} value={v.id}>{rotulo(v)}</option>)}
        </Selecao>
      </div>

      {de === para ? (
        <p className="py-8 text-center text-sm text-tinta-400">Escolha duas versões diferentes.</p>
      ) : erro ? (
        <p className="py-8 text-center text-sm text-bordo-500">{erro.message}</p>
      ) : carregando ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-24" />)}</div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["alterada", "incluida", "removida", "renumerada"].map((k) => {
                const n = dados.resumo[{ alterada: "alteradas", incluida: "incluidas", removida: "removidas", renumerada: "renumeradas" }[k]];
                const T = TIPOS[k];
                return (
                  <span key={k} className={cx("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium", n ? T.cor : "bg-papel-100 text-tinta-300")}>
                    <T.icone className="size-3" /> {n} {T.rotulo.toLowerCase()}{n === 1 ? "" : "s"}
                  </span>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Interruptor ligado={soAlteracoes} aoMudar={setSoAlteracoes} rotulo="Só alterações" />
              <div className="hidden rounded-lg bg-papel-200/70 p-0.5 md:flex">
                {[{ v: false, i: Rows3, r: "Unificado" }, { v: true, i: Columns2, r: "Lado a lado" }].map((o) => (
                  <button key={o.r} onClick={() => setLadoALado(o.v)} className={cx("flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition", ladoALado === o.v ? "bg-white font-medium text-tinta-900 shadow-sm" : "text-tinta-500")}>
                    <o.i className="size-3.5" /> {o.r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {itens.length === 0 ? (
            <p className="rounded-xl bg-white py-10 text-center text-sm text-tinta-500 shadow-card">As duas versões têm o mesmo texto.</p>
          ) : (
            <div className="space-y-3">{itens.map((item, i) => <Clausula key={`${de}-${para}-${i}`} item={item} ladoALado={ladoALado} i={i} />)}</div>
          )}
        </>
      )}
    </section>
  );
};
