import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api, definirAoMutar } from "../api/cliente";

// Cache compartilhado (stale-while-revalidate): ao voltar para uma tela, os
// dados aparecem na hora e são atualizados em segundo plano. Requisições
// iguais e simultâneas viram uma só.
const cache = new Map(); // caminho -> { dados, em }
const emVoo = new Map(); // caminho -> Promise

// Toda gravação deixa o cache "velho": as telas aparecem na hora, mas se atualizam.
definirAoMutar(() => {
  for (const c of cache.values()) c.em = 0;
});

// Contador global de requisições, para a barra de progresso do topo.
let ativas = 0;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());
export const useCarregandoGlobal = () =>
  useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => ativas > 0);

const buscar = (caminho) => {
  if (emVoo.has(caminho)) return emVoo.get(caminho);
  ativas++;
  avisar();
  const p = api
    .get(caminho)
    .then((dados) => {
      cache.set(caminho, { dados, em: Date.now() });
      return dados;
    })
    .finally(() => {
      emVoo.delete(caminho);
      ativas--;
      avisar();
    });
  emVoo.set(caminho, p);
  return p;
};

// Pré-carrega dados (ex.: ao passar o mouse num link).
export const prefetch = (caminho, frescorMs = 15_000) => {
  const c = cache.get(caminho);
  if (c && Date.now() - c.em < frescorMs) return;
  buscar(caminho).catch(() => {});
};

// Troca de usuário: nada do anterior pode aparecer, nem por um instante.
export const limparCache = () => cache.clear();

// Esquece caches (ex.: depois de uma ação que muda os dados).
export const invalidarCache = (prefixo = "") => {
  for (const k of cache.keys()) if (k.startsWith(prefixo)) cache.delete(k);
};

// manterAnterior: em listas filtradas, mostra o resultado anterior até o novo chegar.
export const useApi = (caminho, { ativo = true, frescorMs = 10_000, manterAnterior = false } = {}) => {
  const habilitado = Boolean(caminho && ativo);
  const [estado, setEstado] = useState(() => ({ dados: habilitado ? cache.get(caminho)?.dados ?? null : null, erro: null }));
  const atual = useRef(caminho);
  atual.current = caminho;

  const carregar = useCallback(async () => {
    if (!habilitado) return;
    try {
      const dados = await buscar(caminho);
      if (atual.current === caminho) setEstado({ dados, erro: null });
    } catch (erro) {
      if (atual.current === caminho) setEstado((s) => ({ dados: s.dados, erro: s.dados ? null : erro }));
    }
  }, [caminho, habilitado]);

  useEffect(() => {
    if (!habilitado) return;
    const c = cache.get(caminho);
    setEstado((s) => ({ dados: c?.dados ?? (manterAnterior ? s.dados : null), erro: null }));
    if (!c || Date.now() - c.em > frescorMs) carregar();
  }, [caminho, habilitado, frescorMs, carregar, manterAnterior]);

  const setDados = useCallback((fn) => {
    setEstado((s) => {
      const dados = typeof fn === "function" ? fn(s.dados) : fn;
      cache.set(caminho, { dados, em: Date.now() });
      return { ...s, dados };
    });
  }, [caminho]);

  return {
    dados: estado.dados,
    erro: estado.erro,
    // "carregando" só é verdadeiro quando não há nada para mostrar.
    carregando: habilitado && !estado.dados && !estado.erro,
    recarregar: carregar,
    setDados,
  };
};
