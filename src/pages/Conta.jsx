import { useState } from "react";
import { Save, KeyRound, LogOut } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { api } from "../api/cliente";
import { Botao, Cabecalho, Campo, Interruptor, Avatar } from "../components/ui";
import { Requisitos } from "./TrocarSenha";
import { PAPEL } from "../utils/status";

export default function Conta() {
  const { usuario, atualizar, trocarSenha, sair } = useAuth();
  const toast = useToast();
  const [perfil, setPerfil] = useState({ nome: usuario.nome, telefone: usuario.telefone || "", notificarEmail: usuario.notificarEmail });
  const [senhas, setSenhas] = useState({ atual: "", nova: "", conf: "" });
  const [salvando, setSalvando] = useState(null);

  const salvarPerfil = async (e) => {
    e.preventDefault();
    setSalvando("perfil");
    try {
      atualizar(await api.put("/auth/perfil", perfil));
      toast.sucesso("Dados atualizados");
    } catch (err) {
      toast.erro("Não foi possível salvar", err.message);
    }
    setSalvando(null);
  };

  const salvarSenha = async (e) => {
    e.preventDefault();
    if (senhas.nova !== senhas.conf) return toast.erro("A confirmação não confere com a nova senha.");
    setSalvando("senha");
    try {
      await trocarSenha(senhas.atual, senhas.nova);
      setSenhas({ atual: "", nova: "", conf: "" });
      toast.sucesso("Senha alterada", "Outras sessões abertas foram encerradas.");
    } catch (err) {
      toast.erro("Não foi possível alterar", err.message);
    }
    setSalvando(null);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Cabecalho sobretitulo="Minha conta" titulo="Perfil e segurança" />
      <div className="cartao mb-6 flex animate-surgir items-center gap-4 p-5">
        <Avatar nome={usuario.nome} papel={usuario.papel} tamanho="size-14" />
        <div>
          <p className="titulo-serif text-2xl font-semibold">{usuario.nome}</p>
          <p className="text-sm text-tinta-500">{usuario.email} · {usuario.cargo || PAPEL[usuario.papel]}</p>
        </div>
      </div>
      <form onSubmit={salvarPerfil} className="cartao mb-6 animate-surgir space-y-5 p-5 sm:p-7 [animation-delay:80ms]">
        <h2 className="titulo-serif text-xl font-semibold">Dados e avisos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome" value={perfil.nome} onChange={(e) => setPerfil((p) => ({ ...p, nome: e.target.value }))} maxLength={120} />
          <Campo rotulo="Telefone" value={perfil.telefone} onChange={(e) => setPerfil((p) => ({ ...p, telefone: e.target.value }))} maxLength={30} />
        </div>
        <Interruptor ligado={perfil.notificarEmail} aoMudar={(v) => setPerfil((p) => ({ ...p, notificarEmail: v }))} rotulo="Receber avisos por e-mail" descricao="Novas minutas, mudanças de status, mensagens e minuta final disponível." />
        <div className="flex justify-end"><Botao type="submit" icone={Save} carregando={salvando === "perfil"}>Salvar</Botao></div>
      </form>
      <form onSubmit={salvarSenha} className="cartao animate-surgir space-y-4 p-5 sm:p-7 [animation-delay:160ms]">
        <h2 className="titulo-serif text-xl font-semibold">Alterar senha</h2>
        <Campo rotulo="Senha atual" type="password" autoComplete="current-password" icone={KeyRound} value={senhas.atual} onChange={(e) => setSenhas((s) => ({ ...s, atual: e.target.value }))} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nova senha" type="password" autoComplete="new-password" value={senhas.nova} onChange={(e) => setSenhas((s) => ({ ...s, nova: e.target.value }))} required />
          <Campo rotulo="Confirmação" type="password" autoComplete="new-password" value={senhas.conf} onChange={(e) => setSenhas((s) => ({ ...s, conf: e.target.value }))} required />
        </div>
        <Requisitos senha={senhas.nova} />
        <div className="flex justify-between">
          <Botao type="button" variante="fantasma" icone={LogOut} onClick={() => sair()}>Sair</Botao>
          <Botao type="submit" carregando={salvando === "senha"}>Alterar senha</Botao>
        </div>
      </form>
    </div>
  );
}
