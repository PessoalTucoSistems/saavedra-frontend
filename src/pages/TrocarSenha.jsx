import { useState } from "react";
import { KeyRound, Check } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Botao, Campo, Monograma, cx } from "../components/ui";
import { primeiroNome } from "../utils/formato";

export const regrasSenha = (s) => [
  { ok: s.length >= 8, texto: "Ao menos 8 caracteres" },
  { ok: /[A-Za-z]/.test(s), texto: "Letras" },
  { ok: /\d/.test(s), texto: "Números" },
];

export const Requisitos = ({ senha }) => (
  <ul className="flex flex-wrap gap-2">
    {regrasSenha(senha).map((r) => (
      <li key={r.texto} className={cx("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors", r.ok ? "bg-salvia-50 text-salvia-600" : "bg-papel-200 text-tinta-400")}>
        <Check className={cx("size-3 transition-transform", r.ok ? "scale-100" : "scale-0")} /> {r.texto}
      </li>
    ))}
  </ul>
);

export default function TrocarSenha() {
  const { usuario, trocarSenha, sair } = useAuth();
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [conf, setConf] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (nova !== conf) return setErro("A confirmação não confere com a nova senha.");
    setErro("");
    setEnviando(true);
    try {
      await trocarSenha(atual, nova);
    } catch (err) {
      setErro(err.message);
      setEnviando(false);
    }
  };

  return (
    <div className="textura-linhas flex min-h-dvh items-center justify-center bg-tinta-900 px-5 py-12">
      <div className="w-full max-w-md animate-surgir rounded-2xl bg-papel-50 p-8 shadow-elevado">
        <Monograma className="mb-6 size-12" claro />
        <h1 className="titulo-serif text-3xl font-semibold text-tinta-900">Olá, {primeiroNome(usuario.nome)}.</h1>
        <p className="mt-2 text-sm text-tinta-500">Por segurança, defina uma senha pessoal antes do primeiro acesso. Ela substitui a senha provisória enviada pelo escritório.</p>
        <form onSubmit={enviar} className="mt-7 space-y-4">
          <Campo rotulo="Senha provisória" type="password" autoComplete="current-password" icone={KeyRound} value={atual} onChange={(e) => setAtual(e.target.value)} required />
          <Campo rotulo="Nova senha" type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} required />
          <Requisitos senha={nova} />
          <Campo rotulo="Confirme a nova senha" type="password" autoComplete="new-password" value={conf} onChange={(e) => setConf(e.target.value)} required />
          {erro && <p className="rounded-lg bg-bordo-50 px-3.5 py-2.5 text-sm text-bordo-600">{erro}</p>}
          <Botao type="submit" tamanho="lg" className="w-full" carregando={enviando}>Salvar e entrar</Botao>
          <button type="button" onClick={() => sair()} className="w-full text-center text-xs text-tinta-400 hover:text-tinta-700">Sair</button>
        </form>
      </div>
    </div>
  );
}
