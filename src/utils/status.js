// Ciclo de vida do contrato: rótulos, cores e a "régua" exibida ao cliente.
export const STATUS = {
  RECEBIDO: { rotulo: "Recebido", curto: "Recebido", cor: "bg-sky-50 text-sky-800 ring-sky-200", ponto: "bg-sky-500", descricao: "A minuta chegou ao escritório." },
  EM_ANALISE: { rotulo: "Em análise", curto: "Análise", cor: "bg-bronze-100 text-bronze-700 ring-bronze-300", ponto: "bg-bronze-500", descricao: "A advogada está revisando as cláusulas." },
  AJUSTES: { rotulo: "Aguardando ajustes", curto: "Ajustes", cor: "bg-bordo-50 text-bordo-600 ring-bordo-100", ponto: "bg-bordo-500", descricao: "O escritório pediu ajustes ou informações." },
  ASSINATURA: { rotulo: "Em assinatura", curto: "Assinatura", cor: "bg-violet-50 text-violet-800 ring-violet-200", ponto: "bg-violet-500", descricao: "Versão aprovada, aguardando as assinaturas." },
  FINALIZADO: { rotulo: "Finalizado", curto: "Finalizado", cor: "bg-salvia-50 text-salvia-700 ring-salvia-100", ponto: "bg-salvia-500", descricao: "A minuta final assinada está disponível." },
  CANCELADO: { rotulo: "Cancelado", curto: "Cancelado", cor: "bg-tinta-50 text-tinta-500 ring-tinta-200", ponto: "bg-tinta-400", descricao: "O contrato foi cancelado." },
};

export const ETAPAS = ["RECEBIDO", "EM_ANALISE", "ASSINATURA", "FINALIZADO"];

// Posição na régua (ajustes ficam na etapa de análise).
export const indiceEtapa = (status) => (status === "AJUSTES" ? 1 : ETAPAS.indexOf(status));

export const ABERTOS = ["RECEBIDO", "EM_ANALISE", "AJUSTES", "ASSINATURA"];

export const PAPEL = { ADMIN: "Administradora", ADVOGADO: "Advogado(a)", INTEGRANTE: "Integrante" };
