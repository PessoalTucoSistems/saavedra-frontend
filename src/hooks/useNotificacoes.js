import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/cliente";

// Avisos do sino: consulta a cada 30 s (e ao voltar para a aba). Quando chega
// algo novo, devolve "novidade" (o sino balança) e, se o navegador permitir,
// mostra a notificação na área de trabalho.
export const useNotificacoes = (ativo) => {
  const [estado, setEstado] = useState({ itens: [], naoLidas: 0 });
  const [novidade, setNovidade] = useState(0);
  const vistos = useRef(null);

  const carregar = useCallback(async () => {
    try {
      const dados = await api.get("/notificacoes");
      const ids = new Set(dados.itens.map((n) => n.id));
      if (vistos.current) {
        const novas = dados.itens.filter((n) => !vistos.current.has(n.id) && !n.lidaEm);
        if (novas.length) {
          setNovidade((x) => x + 1);
          if ("Notification" in window && Notification.permission === "granted" && document.visibilityState !== "visible") {
            const n = novas[0];
            const aviso = new Notification(n.titulo, { body: n.texto || "", icon: "/favicon.svg", tag: `sa-${n.id}` });
            aviso.onclick = () => { window.focus(); if (n.contratoId) window.location.assign(`/contratos/${n.contratoId}`); };
          }
        }
      }
      vistos.current = ids;
      setEstado(dados);
    } catch { /* silencioso: tenta de novo no próximo ciclo */ }
  }, []);

  useEffect(() => {
    if (!ativo) return undefined;
    carregar();
    const t = setInterval(carregar, 30_000);
    const foco = () => document.visibilityState === "visible" && carregar();
    document.addEventListener("visibilitychange", foco);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", foco); };
  }, [ativo, carregar]);

  useEffect(() => {
    const base = "Saavedra Advogados · Contratos";
    document.title = estado.naoLidas ? `(${estado.naoLidas}) ${base}` : base;
  }, [estado.naoLidas]);

  const marcarLida = async (id) => {
    setEstado((e) => ({ itens: e.itens.map((n) => (n.id === id ? { ...n, lidaEm: new Date().toISOString() } : n)), naoLidas: Math.max(0, e.naoLidas - (e.itens.find((n) => n.id === id && !n.lidaEm) ? 1 : 0)) }));
    await api.post(`/notificacoes/${id}/lida`).catch(() => {});
  };
  const marcarTodas = async () => {
    setEstado((e) => ({ itens: e.itens.map((n) => ({ ...n, lidaEm: n.lidaEm || new Date().toISOString() })), naoLidas: 0 }));
    await api.post("/notificacoes/lidas").catch(() => {});
  };

  return { ...estado, novidade, recarregar: carregar, marcarLida, marcarTodas };
};
