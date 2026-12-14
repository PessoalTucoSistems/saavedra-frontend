import { lazy, Suspense, useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { api } from "../../api/cliente";
import { useAuth } from "../../contexts/AuthContext";
import { cx } from "../ui";

// O painel do chat (markdown, upload etc.) só é baixado quando abrir pela 1ª vez.
const PainelChat = lazy(() => import("./PainelChat"));

export const Assistente = () => {
  const { ehAdmin } = useAuth();
  const [status, setStatus] = useState(null);
  const [aberto, setAberto] = useState(false);
  const [montado, setMontado] = useState(false);
  const [visto, setVisto] = useState(() => localStorage.getItem("sa_ia_visto") === "1");

  useEffect(() => {
    api.get("/ia/status").then(setStatus).catch(() => setStatus({ ativa: false }));
  }, []);

  // Atalho: Ctrl + / abre e fecha o assistente.
  useEffect(() => {
    const tecla = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setAberto((a) => !a);
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    setMontado(true);
    if (!visto) {
      setVisto(true);
      localStorage.setItem("sa_ia_visto", "1");
    }
  }, [aberto, visto]);

  // Sem chave configurada, só a administradora vê o botão (com a instrução).
  if (!status || (!status.ativa && !ehAdmin)) return null;

  return (
    <>
      {montado && (
        <Suspense fallback={null}>
          <PainelChat aberto={aberto} aoFechar={() => setAberto(false)} ativa={status.ativa} />
        </Suspense>
      )}
      <button
        onClick={() => setAberto((a) => !a)}
        aria-label={aberto ? "Fechar assistente" : "Abrir assistente jurídico com IA"}
        aria-expanded={aberto}
        className={cx(
          "group fixed right-4 bottom-4 z-[70] flex size-14 items-center justify-center rounded-full bg-tinta-900 text-bronze-300 shadow-elevado ring-1 ring-bronze-500/40 transition-all duration-300 hover:scale-105 hover:ring-bronze-400 active:scale-95 sm:right-6 sm:bottom-6",
          aberto && "max-sm:pointer-events-none max-sm:scale-0 max-sm:opacity-0",
          !visto && "animate-pulso",
        )}
      >
        <span className="absolute inset-1 rounded-full ring-1 ring-bronze-500/25" />
        <Sparkles className={cx("absolute size-6 transition-all duration-300", aberto ? "scale-50 rotate-90 opacity-0" : "scale-100 opacity-100")} strokeWidth={1.6} />
        <X className={cx("absolute size-6 transition-all duration-300", aberto ? "scale-100 opacity-100" : "scale-50 -rotate-90 opacity-0")} strokeWidth={1.6} />
        {!aberto && (
          <span className="pointer-events-none absolute right-full mr-3 hidden translate-x-1 rounded-lg bg-tinta-900 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-papel-100 opacity-0 shadow-elevado transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 sm:block">
            Assistente jurídico · IA
          </span>
        )}
      </button>
    </>
  );
};
