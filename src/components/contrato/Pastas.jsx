import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Folder, FolderOpen, Library, User2 } from "lucide-react";
import { cx } from "../ui";

// Monta a árvore a partir da lista plana e soma as contagens de cada subárvore.
export const montarArvore = (lista = []) => {
  const porId = new Map(lista.map((p) => [p.id, { ...p, filhas: [], soma: { ...p.contratos } }]));
  const raizes = [];
  for (const p of porId.values()) {
    const pai = p.parentId ? porId.get(p.parentId) : null;
    if (pai) pai.filhas.push(p);
    else raizes.push(p);
  }
  const ordenar = (a, b) => a.nome.localeCompare(b.nome, "pt-BR");
  const somar = (p) => {
    p.filhas.sort(ordenar);
    for (const f of p.filhas) {
      somar(f);
      p.soma.total += f.soma.total;
      p.soma.abertos += f.soma.abertos;
      p.soma.finalizados += f.soma.finalizados;
    }
  };
  raizes.sort(ordenar).forEach(somar);
  return { raizes, porId };
};

export const caminhoAte = (porId, id) => {
  const caminho = [];
  let p = porId.get(Number(id));
  let guarda = 0;
  while (p && guarda++ < 30) {
    caminho.unshift(p);
    p = p.parentId ? porId.get(p.parentId) : null;
  }
  return caminho;
};

// Lista "achatada" com recuo, para selects de destino.
export const opcoesPastas = (raizes, nivel = 0, saida = []) => {
  for (const p of raizes) {
    saida.push({ id: p.id, nome: p.nome, nivel, tipo: p.tipo });
    opcoesPastas(p.filhas, nivel + 1, saida);
  }
  return saida;
};

const No = ({ pasta, ativa, abertas, alternar, nivel }) => {
  const aberta = abertas.has(pasta.id);
  const selecionada = ativa === pasta.id;
  const Icone = pasta.tipo === "INTEGRANTE" ? User2 : aberta || selecionada ? FolderOpen : Folder;
  return (
    <li>
      <div className={cx("group flex items-center rounded-lg pr-2 transition-colors", selecionada ? "bg-white shadow-card" : "hover:bg-white/60")} style={{ paddingLeft: `${nivel * 14 + 4}px` }}>
        <button onClick={() => alternar(pasta.id)} className={cx("flex size-6 shrink-0 items-center justify-center rounded text-tinta-400 hover:text-tinta-700", !pasta.filhas.length && "invisible")} aria-label={aberta ? "Recolher" : "Expandir"}>
          <ChevronRight className={cx("size-3.5 transition-transform duration-200", aberta && "rotate-90")} />
        </button>
        <Link to={`/contratos/pasta/${pasta.id}`} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-sm">
          <Icone className={cx("size-4 shrink-0", selecionada ? "text-bronze-500" : "text-tinta-400")} strokeWidth={1.7} />
          <span className={cx("truncate", selecionada ? "font-medium text-tinta-900" : "text-tinta-600")}>{pasta.nome}</span>
          {pasta.soma.abertos > 0 && <span className="ml-auto rounded-full bg-bronze-100 px-1.5 text-[0.65rem] font-medium text-bronze-700">{pasta.soma.abertos}</span>}
        </Link>
      </div>
      {aberta && pasta.filhas.length > 0 && (
        <ul className="animate-aparecer">
          {pasta.filhas.map((f) => <No key={f.id} pasta={f} ativa={ativa} abertas={abertas} alternar={alternar} nivel={nivel + 1} />)}
        </ul>
      )}
    </li>
  );
};

export const ArvorePastas = ({ raizes, porId, ativa }) => {
  // Começa com o caminho até a pasta atual expandido.
  const inicial = useMemo(() => new Set(ativa ? caminhoAte(porId, ativa).map((p) => p.id) : []), [ativa, porId]);
  const [manuais, setManuais] = useState(new Map());
  const abertas = useMemo(() => {
    const s = new Set(inicial);
    for (const [id, v] of manuais) (v ? s.add(id) : s.delete(id));
    return s;
  }, [inicial, manuais]);
  const alternar = (id) => setManuais((m) => new Map(m).set(id, !abertas.has(id)));

  return (
    <nav className="text-sm">
      <Link to="/contratos" className={cx("mb-1 flex items-center gap-2 rounded-lg px-3 py-2 transition", !ativa ? "bg-white font-medium text-tinta-900 shadow-card" : "text-tinta-600 hover:bg-white/60")}>
        <Library className={cx("size-4", !ativa ? "text-bronze-500" : "text-tinta-400")} strokeWidth={1.7} /> Contratos
      </Link>
      <ul className="space-y-0.5">
        {raizes.map((p) => <No key={p.id} pasta={p} ativa={ativa} abertas={abertas} alternar={alternar} nivel={0} />)}
      </ul>
    </nav>
  );
};
