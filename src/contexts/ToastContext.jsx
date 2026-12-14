import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

const ToastContext = createContext(null);
let seq = 0;

const ICONES = { sucesso: CheckCircle2, erro: AlertTriangle, info: Info };
const CORES = { sucesso: "text-salvia-500", erro: "text-bordo-500", info: "text-bronze-500" };

export const ToastProvider = ({ children }) => {
  const [itens, setItens] = useState([]);
  const remover = useCallback((id) => setItens((l) => l.filter((t) => t.id !== id)), []);
  const mostrar = useCallback(
    (tipo, titulo, texto, ms = 4500) => {
      const id = ++seq;
      setItens((l) => [...l.slice(-3), { id, tipo, titulo, texto }]);
      setTimeout(() => remover(id), ms);
    },
    [remover],
  );
  const valor = useMemo(
    () => ({
      sucesso: (t, x) => mostrar("sucesso", t, x),
      erro: (t, x) => mostrar("erro", t, x, 6500),
      info: (t, x) => mostrar("info", t, x),
    }),
    [mostrar],
  );
  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-24 sm:right-6 sm:left-auto sm:items-end" aria-live="polite">
        {itens.map((t) => {
          const Icone = ICONES[t.tipo];
          return (
            <div key={t.id} className="pointer-events-auto flex w-full max-w-sm animate-surgir items-start gap-3 rounded-xl bg-tinta-900 px-4 py-3 text-papel-100 shadow-elevado ring-1 ring-white/10">
              <Icone className={`mt-0.5 size-5 shrink-0 ${CORES[t.tipo]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t.titulo}</p>
                {t.texto && <p className="mt-0.5 text-xs text-tinta-300">{t.texto}</p>}
              </div>
              <button onClick={() => remover(t.id)} className="rounded p-0.5 text-tinta-400 hover:text-white" aria-label="Fechar">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
