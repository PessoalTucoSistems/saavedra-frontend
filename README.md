# Saavedra Advogados — Contratos (frontend)

Interface do sistema interno de contratos da Saavedra Advogados: React 19 + Vite + Tailwind v4.

- **Integrantes do cliente** enviam a minuta em Word (assistente em 4 passos), acompanham o status numa régua de etapas, conversam com o escritório e baixam a **minuta final assinada**.
- **Escritório** recebe o alerta (sino com aviso na área de trabalho + e-mail opcional), lê a minuta no navegador, anexa revisões, vê o **histórico de cláusulas** (incluídas, alteradas palavra a palavra, removidas e renumeradas), muda o status e entrega a versão final.
- **Pastas:** Contratos → integrante → cliente → contratos.
- Configuração do formulário de envio, usuários/acessos e conta pessoal.

## Rodando local
```bash
cp .env.example .env.local   # VITE_API_URL=http://localhost:3334
npm install
npm run dev                  # http://localhost:5174
```

## Deploy (Vercel)
Framework Vite, build `npm run build`, saída `dist`. Variável `VITE_API_URL` = URL da API na Render. O `vercel.json` já trata as rotas do SPA e os cabeçalhos de segurança.
