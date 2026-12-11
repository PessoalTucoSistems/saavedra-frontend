import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, definirToken, temToken, aoSessaoExpirar, aoExigirTrocaSenha } from "../api/cliente";
import { limparCache } from "../hooks/useApi";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(temToken());
  const [avisoSessao, setAvisoSessao] = useState("");

  const sair = useCallback((motivo) => {
    definirToken(null);
    limparCache();
    setUsuario(null);
    if (typeof motivo === "string") setAvisoSessao(motivo);
  }, []);

  useEffect(() => {
    aoSessaoExpirar(sair);
    aoExigirTrocaSenha(() => setUsuario((u) => (u ? { ...u, precisaTrocarSenha: true } : u)));
    if (!temToken()) return;
    api.get("/auth/me")
      .then(setUsuario)
      .catch(() => sair())
      .finally(() => setCarregando(false));
  }, [sair]);

  const entrar = useCallback(async (email, senha) => {
    const { token, usuario: u } = await api.post("/auth/login", { email, senha });
    definirToken(token);
    limparCache();
    setAvisoSessao("");
    setUsuario(u);
    return u;
  }, []);

  const trocarSenha = useCallback(async (senhaAtual, novaSenha) => {
    const { token, usuario: u } = await api.post("/auth/senha", { senhaAtual, novaSenha });
    definirToken(token);
    setUsuario(u);
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      carregando,
      entrar,
      sair,
      trocarSenha,
      avisoSessao,
      atualizar: setUsuario,
      ehEscritorio: Boolean(usuario && usuario.papel !== "INTEGRANTE"),
      ehAdmin: usuario?.papel === "ADMIN",
    }),
    [usuario, carregando, entrar, sair, trocarSenha, avisoSessao],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
