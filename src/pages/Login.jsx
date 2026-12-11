import { useState } from "react";
import { Mail, Lock, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Botao, Campo, Logo, Balanca, Monograma } from "../components/ui";

export default function Login() {
  const { entrar, avisoSessao } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await entrar(email, senha);
    } catch (err) {
      setErro(err.message);
      setEnviando(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Painel institucional */}
      <section className="textura-linhas relative hidden overflow-hidden bg-tinta-900 lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="absolute -top-40 -right-40 size-[34rem] rounded-full bg-bronze-500/10 blur-3xl" />
        <div className="absolute -bottom-52 -left-32 size-[30rem] rounded-full bg-sky-900/30 blur-3xl" />
        <div className="relative animate-surgir"><Logo /></div>
        <div className="relative">
          <Balanca animada className="mb-10 h-44 w-44 text-bronze-400/80" />
          <h1 className="titulo-serif max-w-lg animate-surgir text-5xl leading-[1.08] font-medium text-papel-100 [animation-delay:200ms]">
            Cada cláusula, <em className="text-bronze-300">no seu devido lugar.</em>
          </h1>
          <p className="mt-5 max-w-md animate-surgir text-[0.95rem] leading-relaxed text-tinta-300 [animation-delay:350ms]">
            Envio de minutas, revisão com histórico de cláusulas e entrega do contrato assinado, num só lugar.
          </p>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-tinta-400">
          <ShieldCheck className="size-4 text-bronze-500" /> Ambiente restrito · Acesso individual e registrado
        </div>
      </section>

      {/* Formulário */}
      <section className="relative flex items-center justify-center bg-papel-100 px-6 py-14">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex animate-surgir flex-col items-center text-center lg:hidden">
            <Monograma className="mb-4 size-16" claro />
            <p className="titulo-serif text-3xl font-semibold tracking-[0.14em] text-tinta-900">SAAVEDRA</p>
            <p className="mt-1 text-[0.62rem] font-medium tracking-[0.42em] text-bronze-600">ADVOGADOS</p>
          </div>
          <div className="animate-surgir [animation-delay:120ms]">
            <p className="text-[0.7rem] font-semibold tracking-[0.25em] text-bronze-600 uppercase">Área de contratos</p>
            <h2 className="titulo-serif mt-1 text-4xl font-semibold text-tinta-900">Bem-vindo(a)</h2>
            <p className="mt-2 text-sm text-tinta-500">Entre com o e-mail e a senha enviados pelo escritório.</p>
          </div>

          {avisoSessao && <p className="mt-6 animate-aparecer rounded-lg bg-bronze-100 px-3.5 py-2.5 text-sm text-bronze-700">{avisoSessao}</p>}

          <form onSubmit={enviar} className="mt-8 animate-surgir space-y-4 [animation-delay:220ms]">
            <Campo rotulo="E-mail" type="email" autoComplete="email" icone={Mail} value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="voce@empresa.com.br" />
            <div className="relative">
              <Campo rotulo="Senha" type={ver ? "text" : "password"} autoComplete="current-password" icone={Lock} value={senha} onChange={(e) => setSenha(e.target.value)} required placeholder="••••••••" />
              <button type="button" onClick={() => setVer((v) => !v)} className="absolute right-3 bottom-3 text-tinta-300 hover:text-tinta-600" aria-label={ver ? "Ocultar senha" : "Mostrar senha"}>
                {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {erro && <p className="animate-aparecer rounded-lg bg-bordo-50 px-3.5 py-2.5 text-sm text-bordo-600">{erro}</p>}
            <Botao type="submit" tamanho="lg" className="group w-full" carregando={enviando}>
              Entrar <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Botao>
          </form>
          <p className="mt-8 text-center text-xs text-tinta-400">Esqueceu a senha? Fale com o escritório para receber uma nova senha provisória.</p>
        </div>
      </section>
    </div>
  );
}
