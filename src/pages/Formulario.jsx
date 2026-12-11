import { useEffect, useState } from "react";
import { Plus, ArrowUp, ArrowDown, Pencil, Trash2, Type, AlignLeft, Calendar, DollarSign, Hash, List, IdCard, X, Eye } from "lucide-react";
import { useToast } from "../contexts/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../api/cliente";
import { Botao, Cabecalho, Campo, Selecao, Modal, Interruptor, Esqueleto, ErroCarregar, cx } from "../components/ui";

const TIPOS = {
  texto: { rotulo: "Texto curto", icone: Type },
  texto_longo: { rotulo: "Texto longo", icone: AlignLeft },
  data: { rotulo: "Data", icone: Calendar },
  moeda: { rotulo: "Valor (R$)", icone: DollarSign },
  numero: { rotulo: "Número", icone: Hash },
  selecao: { rotulo: "Lista de opções", icone: List },
  documento: { rotulo: "CPF/CNPJ", icone: IdCard },
};

const FormCampo = ({ campo, aoFechar, aoSalvar }) => {
  const toast = useToast();
  const [f, setF] = useState(campo?.id ? { ...campo, ajuda: campo.ajuda || "" } : { rotulo: "", tipo: "texto", obrigatorio: false, ajuda: "", opcoes: [] });
  const [opcao, setOpcao] = useState("");
  const [salvando, setSalvando] = useState(false);

  const addOpcao = () => {
    const o = opcao.trim();
    if (o && !f.opcoes.includes(o)) setF((x) => ({ ...x, opcoes: [...x.opcoes, o] }));
    setOpcao("");
  };

  const salvar = async () => {
    setSalvando(true);
    try {
      const corpo = { rotulo: f.rotulo, tipo: f.tipo, obrigatorio: f.obrigatorio, ajuda: f.ajuda || null, opcoes: f.tipo === "selecao" ? f.opcoes : [], ativo: f.ativo ?? true };
      if (campo?.id) await api.put(`/campos/${campo.id}`, corpo);
      else await api.post("/campos", corpo);
      toast.sucesso("Campo salvo");
      aoSalvar();
    } catch (err) {
      toast.erro("Não foi possível salvar", err.message);
      setSalvando(false);
    }
  };

  return (
    <Modal aberto aoFechar={aoFechar} titulo={campo?.id ? "Editar campo" : "Novo campo"} rodape={<><Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao onClick={salvar} carregando={salvando}>Salvar</Botao></>}>
      <div className="space-y-4">
        <Campo rotulo="Pergunta / nome do campo" obrigatorio value={f.rotulo} onChange={(e) => setF((x) => ({ ...x, rotulo: e.target.value }))} maxLength={120} placeholder="Ex.: Forma de pagamento" />
        <Selecao rotulo="Tipo de resposta" value={f.tipo} onChange={(e) => setF((x) => ({ ...x, tipo: e.target.value }))}>
          {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t.rotulo}</option>)}
        </Selecao>
        {f.tipo === "selecao" && (
          <div className="rounded-xl bg-papel-100 p-4">
            <p className="mb-2 text-[0.8rem] font-medium text-tinta-700">Opções</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {f.opcoes.map((o) => (
                <span key={o} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs text-tinta-700 shadow-card">
                  {o}
                  <button onClick={() => setF((x) => ({ ...x, opcoes: x.opcoes.filter((y) => y !== o) }))} className="text-tinta-300 hover:text-bordo-500" aria-label={`Remover ${o}`}><X className="size-3" /></button>
                </span>
              ))}
              {!f.opcoes.length && <span className="text-xs text-tinta-400">Nenhuma opção ainda.</span>}
            </div>
            <div className="flex gap-2">
              <input value={opcao} onChange={(e) => setOpcao(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addOpcao())} placeholder="Nova opção e Enter" className="h-9 flex-1 rounded-lg border-0 bg-white px-3 text-sm ring-1 ring-tinta-200 focus:ring-2 focus:ring-bronze-400 focus:outline-none" />
              <Botao tamanho="sm" variante="secundario" onClick={addOpcao}>Adicionar</Botao>
            </div>
          </div>
        )}
        <Campo rotulo="Texto de ajuda" value={f.ajuda} onChange={(e) => setF((x) => ({ ...x, ajuda: e.target.value }))} maxLength={250} placeholder="Aparece abaixo do campo, para orientar o preenchimento" />
        <Interruptor ligado={f.obrigatorio} aoMudar={(v) => setF((x) => ({ ...x, obrigatorio: v }))} rotulo="Preenchimento obrigatório" />
        {campo?.id && <Interruptor ligado={f.ativo} aoMudar={(v) => setF((x) => ({ ...x, ativo: v }))} rotulo="Ativo" descricao="Desativado, o campo some do formulário mas as respostas antigas continuam nos contratos." />}
      </div>
    </Modal>
  );
};

export default function Formulario() {
  const toast = useToast();
  const { dados, erro, carregando, recarregar } = useApi("/campos?todos=true");
  const [lista, setLista] = useState([]);
  const [editando, setEditando] = useState(null);
  const [excluindo, setExcluindo] = useState(null);

  useEffect(() => { if (dados) setLista(dados); }, [dados]);

  const mover = async (i, d) => {
    const nova = [...lista];
    [nova[i], nova[i + d]] = [nova[i + d], nova[i]];
    setLista(nova);
    try {
      await api.put("/campos/ordem", { ids: nova.map((c) => c.id) });
    } catch (err) {
      toast.erro("Não foi possível reordenar", err.message);
      recarregar();
    }
  };

  const excluir = async () => {
    try {
      await api.del(`/campos/${excluindo.id}`);
      toast.sucesso("Campo excluído");
      setExcluindo(null);
      recarregar();
    } catch (err) {
      toast.erro("Não foi possível excluir", err.message);
    }
  };

  return (
    <>
      <Cabecalho
        sobretitulo="Escritório"
        titulo="Formulário de envio"
        descricao="As perguntas que o integrante responde ao enviar uma minuta. Ajuste à sua regra: as alterações valem para os próximos envios."
        acoes={<Botao icone={Plus} onClick={() => setEditando({})}>Novo campo</Botao>}
      />
      {erro ? (
        <ErroCarregar erro={erro} tentar={recarregar} />
      ) : carregando ? (
        <div className="space-y-2">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-16" />)}</div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <div className="cartao divide-y divide-papel-100 overflow-hidden">
            {lista.map((c, i) => {
              const T = TIPOS[c.tipo];
              return (
                <div key={c.id} style={{ "--i": i }} className={cx("escalonar flex items-center gap-3 px-4 py-3.5 sm:px-5", !c.ativo && "opacity-50")}>
                  <div className="flex flex-col">
                    <button disabled={i === 0} onClick={() => mover(i, -1)} className="rounded p-0.5 text-tinta-300 hover:text-tinta-700 disabled:invisible" aria-label="Subir"><ArrowUp className="size-3.5" /></button>
                    <button disabled={i === lista.length - 1} onClick={() => mover(i, 1)} className="rounded p-0.5 text-tinta-300 hover:text-tinta-700 disabled:invisible" aria-label="Descer"><ArrowDown className="size-3.5" /></button>
                  </div>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-papel-100 text-bronze-600"><T.icone className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-tinta-900">{c.rotulo}{c.obrigatorio && <span className="ml-0.5 text-bordo-500">*</span>}</p>
                    <p className="truncate text-xs text-tinta-400">{T.rotulo}{c.tipo === "selecao" && ` · ${c.opcoes.length} opções`}{!c.ativo && " · inativo"}</p>
                  </div>
                  <button onClick={() => setEditando(c)} className="rounded-lg p-2 text-tinta-400 hover:bg-papel-100 hover:text-tinta-800" aria-label="Editar"><Pencil className="size-4" /></button>
                  <button onClick={() => setExcluindo(c)} className="rounded-lg p-2 text-tinta-400 hover:bg-bordo-50 hover:text-bordo-500" aria-label="Excluir"><Trash2 className="size-4" /></button>
                </div>
              );
            })}
            {!lista.length && <p className="px-5 py-12 text-center text-sm text-tinta-400">Nenhum campo. O integrante enviará apenas a minuta e o título.</p>}
          </div>
          <aside className="cartao h-fit p-5 xl:sticky xl:top-24">
            <p className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-tinta-400 uppercase"><Eye className="size-3.5" /> Como o integrante vê</p>
            <div className="space-y-3">
              {lista.filter((c) => c.ativo).map((c) => (
                <div key={c.id}>
                  <p className="mb-1 text-xs font-medium text-tinta-700">{c.rotulo}{c.obrigatorio && <span className="text-bordo-500">*</span>}</p>
                  <div className={cx("rounded-md bg-papel-50 ring-1 ring-papel-200", c.tipo === "texto_longo" ? "h-14" : "h-8")} />
                  {c.ajuda && <p className="mt-1 text-[0.68rem] text-tinta-400">{c.ajuda}</p>}
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
      {editando && <FormCampo campo={editando} aoFechar={() => setEditando(null)} aoSalvar={() => { setEditando(null); recarregar(); }} />}
      {excluindo && (
        <Modal aberto aoFechar={() => setExcluindo(null)} titulo="Excluir campo?" subtitulo={excluindo.rotulo} rodape={<><Botao variante="secundario" onClick={() => setExcluindo(null)}>Cancelar</Botao><Botao variante="perigo" onClick={excluir}>Excluir</Botao></>}>
          <p className="text-sm text-tinta-600">O campo sai do formulário. As respostas já enviadas continuam visíveis nos contratos antigos. Se preferir só esconder, edite e desative.</p>
        </Modal>
      )}
    </>
  );
}
