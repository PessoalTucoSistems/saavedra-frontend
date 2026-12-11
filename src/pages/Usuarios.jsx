import { useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus, KeyRound, Copy, Check, Folder, Pencil, ShieldCheck, Users as UsersIcon, Building2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { useApi } from "../hooks/useApi";
import { api } from "../api/cliente";
import { Botao, Cabecalho, Campo, Selecao, Modal, Interruptor, Avatar, Esqueleto, ErroCarregar, Vazio, cx } from "../components/ui";
import { PAPEL } from "../utils/status";
import { relativo } from "../utils/formato";

const SenhaGerada = ({ usuario, senha, aoFechar }) => {
  const [copiado, setCopiado] = useState(false);
  const texto = `Olá, ${usuario.nome.split(" ")[0]}! Seu acesso ao sistema de contratos da Saavedra Advogados:\n\nEndereço: ${window.location.origin}\nE-mail: ${usuario.email}\nSenha provisória: ${senha}\n\nNo primeiro acesso você vai definir uma senha pessoal.`;
  const copiar = async () => {
    await navigator.clipboard.writeText(texto).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };
  return (
    <Modal aberto aoFechar={aoFechar} titulo="Acesso pronto" subtitulo="Envie estes dados ao usuário. A senha não será exibida novamente." rodape={<><Botao variante="secundario" onClick={aoFechar}>Fechar</Botao><Botao icone={copiado ? Check : Copy} onClick={copiar}>{copiado ? "Copiado!" : "Copiar mensagem"}</Botao></>}>
      <div className="rounded-xl bg-tinta-900 p-5 text-papel-100">
        <p className="text-xs text-tinta-400">E-mail</p>
        <p className="font-medium">{usuario.email}</p>
        <p className="mt-3 text-xs text-tinta-400">Senha provisória</p>
        <p className="font-mono text-2xl tracking-[0.2em] text-bronze-300">{senha}</p>
      </div>
      <p className="mt-4 text-xs text-tinta-500">No primeiro acesso o sistema pede para criar uma senha pessoal.</p>
    </Modal>
  );
};

const FormUsuario = ({ usuario, aoFechar, aoSalvar }) => {
  const toast = useToast();
  const [f, setF] = useState(usuario ? { ...usuario, cargo: usuario.cargo || "", telefone: usuario.telefone || "" } : { nome: "", email: "", papel: "INTEGRANTE", cargo: "", telefone: "", verTodas: false, criarPasta: true });
  const [salvando, setSalvando] = useState(false);
  const mudar = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const salvar = async (e) => {
    e?.preventDefault();
    setSalvando(true);
    try {
      const corpo = { nome: f.nome, email: f.email, papel: f.papel, cargo: f.cargo || null, telefone: f.telefone || null, verTodas: f.verTodas };
      if (usuario) {
        await api.put(`/usuarios/${usuario.id}`, { ...corpo, status: f.status });
        toast.sucesso("Usuário atualizado");
        aoSalvar();
      } else {
        const r = await api.post("/usuarios", { ...corpo, criarPasta: f.criarPasta });
        aoSalvar(r);
      }
    } catch (err) {
      toast.erro("Não foi possível salvar", err.message);
      setSalvando(false);
    }
  };

  return (
    <Modal aberto aoFechar={aoFechar} titulo={usuario ? "Editar usuário" : "Novo usuário"} rodape={<><Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao onClick={salvar} carregando={salvando}>{usuario ? "Salvar" : "Criar acesso"}</Botao></>}>
      <form onSubmit={salvar} className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {["INTEGRANTE", "ADVOGADO", "ADMIN"].map((p) => (
            <button type="button" key={p} onClick={() => setF((x) => ({ ...x, papel: p }))} className={cx("rounded-xl px-2 py-3 text-center text-xs font-medium ring-1 transition", f.papel === p ? "bg-tinta-900 text-white ring-tinta-900" : "bg-white text-tinta-600 ring-papel-300 hover:ring-bronze-400")}>
              {p === "INTEGRANTE" ? <Building2 className="mx-auto mb-1 size-4" /> : <ShieldCheck className="mx-auto mb-1 size-4" />}
              {PAPEL[p]}
            </button>
          ))}
        </div>
        <p className="text-xs text-tinta-500">
          {f.papel === "INTEGRANTE" ? "Equipe do cliente: envia minutas, acompanha o status e baixa a minuta final." : f.papel === "ADVOGADO" ? "Equipe do escritório: revisa, muda status e entrega a minuta final." : "Acesso total, inclusive usuários e exclusões."}
        </p>
        <Campo rotulo="Nome completo" obrigatorio value={f.nome} onChange={mudar("nome")} maxLength={120} />
        <Campo rotulo="E-mail" obrigatorio type="email" value={f.email} onChange={mudar("email")} maxLength={160} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Cargo" value={f.cargo} onChange={mudar("cargo")} maxLength={80} placeholder={f.papel === "INTEGRANTE" ? "Ex.: Diretor comercial" : "Ex.: Advogada associada"} />
          <Campo rotulo="Telefone" value={f.telefone} onChange={mudar("telefone")} maxLength={30} />
        </div>
        {f.papel === "INTEGRANTE" && (
          <div className="space-y-4 rounded-xl bg-papel-100 p-4">
            {!usuario && <Interruptor ligado={f.criarPasta} aoMudar={(v) => setF((x) => ({ ...x, criarPasta: v }))} rotulo="Criar a pasta do integrante" descricao={`Contratos › ${f.nome || "Nome do integrante"}`} />}
            <Interruptor ligado={f.verTodas} aoMudar={(v) => setF((x) => ({ ...x, verTodas: v }))} rotulo="Ver todas as pastas" descricao="Para quem precisa acompanhar os contratos de todos os integrantes." />
          </div>
        )}
        {usuario && (
          <Selecao rotulo="Situação" value={f.status} onChange={mudar("status")}>
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo (sem acesso)</option>
          </Selecao>
        )}
      </form>
    </Modal>
  );
};

export default function Usuarios() {
  const { usuario: eu, ehAdmin } = useAuth();
  const toast = useToast();
  const { dados, erro, carregando, recarregar } = useApi("/usuarios");
  const [form, setForm] = useState(null);
  const [senha, setSenha] = useState(null);
  const [filtro, setFiltro] = useState("todos");

  const redefinir = async (u) => {
    try {
      const r = await api.post(`/usuarios/${u.id}/senha`);
      setSenha({ usuario: u, senha: r.senhaProvisoria });
    } catch (err) {
      toast.erro("Não foi possível redefinir", err.message);
    }
  };

  const lista = (dados || []).filter((u) => filtro === "todos" || (filtro === "escritorio" ? u.papel !== "INTEGRANTE" : u.papel === "INTEGRANTE"));

  return (
    <>
      <Cabecalho
        sobretitulo="Escritório"
        titulo="Usuários e acessos"
        descricao="Cada integrante do cliente recebe um acesso individual e a sua própria pasta em Contratos."
        acoes={ehAdmin && <Botao icone={UserPlus} onClick={() => setForm({})}>Novo usuário</Botao>}
      />
      <div className="mb-4 flex gap-1.5">
        {[{ id: "todos", r: "Todos" }, { id: "integrantes", r: "Integrantes" }, { id: "escritorio", r: "Escritório" }].map((f) => (
          <button key={f.id} onClick={() => setFiltro(f.id)} className={cx("rounded-full px-3 py-1.5 text-xs font-medium transition", filtro === f.id ? "bg-tinta-900 text-white" : "bg-white text-tinta-600 shadow-card hover:bg-papel-50")}>{f.r}</button>
        ))}
      </div>
      {erro ? (
        <ErroCarregar erro={erro} tentar={recarregar} />
      ) : carregando ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Esqueleto key={i} className="h-20" />)}</div>
      ) : lista.length === 0 ? (
        <Vazio icone={UsersIcon} titulo="Ninguém por aqui" texto="Cadastre os integrantes para que possam enviar minutas." />
      ) : (
        <div className="cartao divide-y divide-papel-100 overflow-hidden">
          {lista.map((u, i) => (
            <div key={u.id} style={{ "--i": i }} className={cx("escalonar flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center", u.status === "inativo" && "opacity-55")}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar nome={u.nome} papel={u.papel} tamanho="size-10" />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-tinta-900">
                    {u.nome}
                    <span className={cx("rounded-full px-2 py-0.5 text-[0.65rem] font-medium", u.papel === "INTEGRANTE" ? "bg-papel-200 text-tinta-600" : "bg-tinta-900 text-bronze-300")}>{PAPEL[u.papel]}</span>
                    {u.verTodas && u.papel === "INTEGRANTE" && <span className="rounded-full bg-bronze-100 px-2 py-0.5 text-[0.65rem] font-medium text-bronze-700">vê todas as pastas</span>}
                    {u.status === "inativo" && <span className="rounded-full bg-bordo-50 px-2 py-0.5 text-[0.65rem] font-medium text-bordo-600">inativo</span>}
                  </p>
                  <p className="truncate text-xs text-tinta-400">
                    {u.email}{u.cargo && ` · ${u.cargo}`} · {u.precisaTrocarSenha ? <span className="text-bronze-600">aguardando 1º acesso</span> : u.ultimoAcessoEm ? `último acesso ${relativo(u.ultimoAcessoEm)}` : "nunca acessou"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 sm:justify-end">
                {u.papel === "INTEGRANTE" && (
                  <span className="mr-2 text-xs text-tinta-400">{u.contratosEnviados} enviado{u.contratosEnviados === 1 ? "" : "s"}</span>
                )}
                {u.pastaId && <Link to={`/contratos/pasta/${u.pastaId}`}><Botao variante="fantasma" tamanho="sm" icone={Folder}>Pasta</Botao></Link>}
                {ehAdmin && (
                  <>
                    <Botao variante="fantasma" tamanho="sm" icone={Pencil} onClick={() => setForm(u)}>Editar</Botao>
                    {u.id !== eu.id && <Botao variante="fantasma" tamanho="sm" icone={KeyRound} onClick={() => redefinir(u)}>Nova senha</Botao>}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {form && (
        <FormUsuario
          usuario={form.id ? form : null}
          aoFechar={() => setForm(null)}
          aoSalvar={(r) => {
            setForm(null);
            recarregar();
            if (r?.senhaProvisoria) setSenha({ usuario: r.usuario, senha: r.senhaProvisoria });
          }}
        />
      )}
      {senha && <SenhaGerada {...senha} aoFechar={() => setSenha(null)} />}
    </>
  );
}
