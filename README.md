# Cartas de consórcio (desafio Consórcio Market)

Site que lista as 3 cartas devolvidas pela API e deixa escolher a ordem:
**menor entrada**, **maior crédito** ou **menor custo** (taxa de juros ao mês, calculada no navegador).

## Como funciona

- `server.js`: servidor Node sem dependências. Chama a API com a chave (cabeçalho `Authorization: Bearer`) e entrega o resultado em `/api/cartas`. Assim a chave nunca chega ao navegador e não há problema de CORS.
- `public/`: a página. Busca as cartas uma vez, guarda a resposta e reordena sem chamar a API de novo. O botão "Sortear outras cartas" faz uma nova chamada.
- `public/custo.js`: cálculo do custo mensal (resolve `financiado = parcela × (1 − (1 + i)^−n) ÷ i` por bisseção; custo 0% quando o saldo devedor é menor ou igual ao valor financiado).

## Rodar no seu computador (Node 18 ou mais novo)

```bash
cp .env.example .env        # depois edite o .env e cole a chave
npm start                   # abre em http://localhost:3000
```

Ou sem arquivo, só com a variável de ambiente:

```bash
CM_API_KEY="sua_chave" npm start
```

## Colocar no ar (exemplo: Render)

1. Suba esta pasta para um repositório no GitHub (o `.env` já está no `.gitignore`).
2. No Render, crie um **Web Service** apontando para o repositório.
3. Build command: deixe vazio. Start command: `npm start`.
4. Em **Environment**, crie a variável `CM_API_KEY` com a sua chave.
5. Publique e envie o link do site e o link do repositório.

Railway, Fly.io e outros serviços que rodam Node funcionam do mesmo jeito.

## Atenção

- Nunca coloque a chave no código nem no GitHub.
- A chave tem validade (11/12/2026, 15h54, horário de Brasília). Depois disso o site mostra erro até você trocar o valor de `CM_API_KEY`.
