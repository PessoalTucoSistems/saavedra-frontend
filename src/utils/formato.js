const fusoBR = "America/Sao_Paulo";

export const data = (v) => (v ? new Date(v.length === 10 ? `${v}T12:00:00` : v).toLocaleDateString("pt-BR", { timeZone: fusoBR }) : "—");
export const dataHora = (v) =>
  v ? new Date(v).toLocaleString("pt-BR", { timeZone: fusoBR, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
export const dataExtenso = (v) => (v ? new Date(v.length === 10 ? `${v}T12:00:00` : v).toLocaleDateString("pt-BR", { timeZone: fusoBR, day: "numeric", month: "long", year: "numeric" }) : "—");

export const relativo = (v) => {
  if (!v) return "";
  const seg = Math.round((Date.now() - new Date(v).getTime()) / 1000);
  if (seg < 45) return "agora mesmo";
  const min = Math.round(seg / 60);
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return "ontem";
  if (d < 30) return `há ${d} dias`;
  return data(v);
};

// Dias até a data (negativo = vencido).
export const diasAte = (iso) => {
  if (!iso) return null;
  const hoje = new Date(new Date().toLocaleDateString("en-CA", { timeZone: fusoBR }) + "T12:00:00");
  return Math.round((new Date(`${iso}T12:00:00`) - hoje) / 86_400_000);
};

export const prazoTexto = (iso) => {
  const d = diasAte(iso);
  if (d === null) return null;
  if (d < 0) return `vencido há ${-d} dia${d === -1 ? "" : "s"}`;
  if (d === 0) return "vence hoje";
  if (d === 1) return "vence amanhã";
  return `em ${d} dias`;
};

export const moeda = (v) => (v === null || v === undefined || v === "" ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

export const bytes = (n) => {
  if (!n && n !== 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
};

export const iniciais = (nome = "") =>
  nome
    .replace(/^(dra?\.?|sr\.?|sra\.?)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

export const primeiroNome = (nome = "") => nome.replace(/^(dra?\.?)\s+/i, "").split(/\s+/)[0];

export const saudacao = () => {
  const h = Number(new Date().toLocaleString("en-US", { timeZone: fusoBR, hour: "numeric", hour12: false }));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};

export const documento = (v) => {
  const d = String(v || "").replace(/\D/g, "");
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return v;
};

export const valorCampo = (c) => {
  if (c.tipo === "moeda") return moeda(c.valor);
  if (c.tipo === "data") return data(c.valor);
  if (c.tipo === "documento") return documento(c.valor);
  if (c.tipo === "numero") return Number(c.valor).toLocaleString("pt-BR");
  return c.valor;
};
