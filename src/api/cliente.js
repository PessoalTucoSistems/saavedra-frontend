// Cliente HTTP único. O token fica em memória + localStorage; 401 derruba a sessão.
export const BASE = (import.meta.env.VITE_API_URL || "http://localhost:3334").replace(/\/$/, "");
const CHAVE_TOKEN = "sa_token";

let token = localStorage.getItem(CHAVE_TOKEN);
let aoExpirar = () => {};
let aoMutar = () => {};
let aoTrocarSenha = () => {};
export const definirAoMutar = (fn) => { aoMutar = fn; };
export const aoExigirTrocaSenha = (fn) => { aoTrocarSenha = fn; };

export const definirToken = (novo) => {
  token = novo;
  if (novo) localStorage.setItem(CHAVE_TOKEN, novo);
  else localStorage.removeItem(CHAVE_TOKEN);
};
export const temToken = () => Boolean(token);
export const aoSessaoExpirar = (fn) => { aoExpirar = fn; };

export class ErroApi extends Error {
  constructor(status, mensagem, codigo) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

const tratarErro = (status, dados, caminho) => {
  if (status === 401 && token && !caminho.startsWith("/auth/login")) aoExpirar(dados.error);
  if (status === 403 && dados.codigo === "TROCAR_SENHA") aoTrocarSenha();
  return new ErroApi(status, dados.error || "Não foi possível concluir. Tente novamente.", dados.codigo);
};

const requisicao = async (metodo, caminho, corpo, { sinal } = {}) => {
  let resposta;
  try {
    resposta = await fetch(`${BASE}/api${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      signal: sinal,
    });
  } catch (erro) {
    if (erro.name === "AbortError") throw erro;
    throw new ErroApi(0, "Sem conexão com o servidor. Verifique sua internet e tente de novo.");
  }
  if (metodo !== "GET" && resposta.ok) aoMutar(caminho);
  if (resposta.status === 204) return null;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw tratarErro(resposta.status, dados, caminho);
  return dados;
};

// Envio de arquivo com barra de progresso (fetch não informa progresso de upload).
const enviar = (metodo, caminho, formulario, aoProgredir) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(metodo, `${BASE}/api${caminho}`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && aoProgredir?.(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new ErroApi(0, "Sem conexão com o servidor. Verifique sua internet e tente de novo."));
    xhr.onload = () => {
      let dados = {};
      try { dados = JSON.parse(xhr.responseText || "{}"); } catch { /* resposta vazia */ }
      if (xhr.status >= 200 && xhr.status < 300) {
        aoMutar(caminho);
        resolve(dados);
      } else reject(tratarErro(xhr.status, dados, caminho));
    };
    xhr.send(formulario);
  });

// Download autenticado: busca o arquivo e dispara o "salvar como".
const baixar = async (arquivoId, nomeSugerido) => {
  let nome = nomeSugerido;
  const resposta = await fetch(`${BASE}/api/arquivos/${arquivoId}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }).catch(() => null);
  if (!resposta) throw new ErroApi(0, "Sem conexão com o servidor.");
  if (!resposta.ok) throw tratarErro(resposta.status, await resposta.json().catch(() => ({})), "/arquivos");
  const cabecalho = resposta.headers.get("Content-Disposition") || "";
  const doServidor = /filename\*=UTF-8''([^;]+)/i.exec(cabecalho);
  if (!nome && doServidor) nome = decodeURIComponent(doServidor[1]);
  const blob = await resposta.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome || "arquivo";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

// Resposta em tempo real (texto em partes): usada pelo assistente de IA.
const transmitir = async (caminho, corpo, aoParte, { sinal } = {}) => {
  let resposta;
  try {
    resposta = await fetch(`${BASE}/api${caminho}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(corpo),
      signal: sinal,
    });
  } catch (erro) {
    if (erro.name === "AbortError") throw erro;
    throw new ErroApi(0, "Sem conexão com o servidor. Verifique sua internet e tente de novo.");
  }
  if (!resposta.ok) throw tratarErro(resposta.status, await resposta.json().catch(() => ({})), caminho);
  const leitor = resposta.body.getReader();
  const decodificador = new TextDecoder();
  let texto = "";
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    texto += decodificador.decode(value, { stream: true });
    aoParte(texto);
  }
  return texto;
};

export const api = {
  transmitir,
  get: (c, o) => requisicao("GET", c, undefined, o),
  post: (c, b, o) => requisicao("POST", c, b ?? {}, o),
  put: (c, b, o) => requisicao("PUT", c, b ?? {}, o),
  del: (c, o) => requisicao("DELETE", c, undefined, o),
  enviar,
  baixar,
};

export const qs = (params) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== "" && v !== false) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};
