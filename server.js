// Servidor sem dependências (Node 18+). Faz duas coisas:
//   1. GET /api/cartas  -> chama a API do Consórcio Market com a chave secreta
//   2. serve os arquivos da pasta public/
// A chave NUNCA vai para o navegador nem para o repositório: ela vem da
// variável de ambiente CM_API_KEY (ou de um arquivo .env local, ignorado pelo git).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");

// Carrega .env local (só para desenvolvimento). Variáveis já definidas no ambiente têm prioridade.
try {
  for (const linha of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
} catch {
  /* sem .env: tudo bem em produção */
}

const API_URL =
  process.env.CM_API_URL || "https://www.consorciomarket.com.br/api/teste-candidato/cartas";
const PORT = Number(process.env.PORT) || 3000;

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function responderJson(res, status, corpo, extras = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extras,
  });
  res.end(JSON.stringify(corpo));
}

async function buscarCartas(res) {
  const chave = process.env.CM_API_KEY;
  if (!chave) {
    return responderJson(res, 500, {
      error: "chave_ausente",
      message: "A variável de ambiente CM_API_KEY não está configurada no servidor.",
    });
  }

  try {
    const resposta = await fetch(API_URL, {
      headers: { Authorization: `Bearer ${chave}` },
      signal: AbortSignal.timeout(15000),
    });
    const dados = await resposta.json().catch(() => null);

    if (!resposta.ok) {
      const extras = {};
      const espera = resposta.headers.get("retry-after");
      if (espera) extras["Retry-After"] = espera;
      return responderJson(
        res,
        resposta.status,
        {
          error: dados?.error ?? "erro_na_api",
          message: dados?.message ?? "A API de cartas respondeu com erro.",
        },
        extras
      );
    }

    // A lista pode vir com menos de 3 cartas.
    responderJson(res, 200, { cartas: Array.isArray(dados?.cartas) ? dados.cartas : [] });
  } catch {
    responderJson(res, 502, {
      error: "api_indisponivel",
      message: "Não foi possível falar com a API de cartas. Tente de novo em instantes.",
    });
  }
}

function servirArquivo(req, res) {
  const caminhoUrl = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const relativo = caminhoUrl === "/" ? "index.html" : caminhoUrl.replace(/^\/+/, "");
  const arquivo = path.join(PUBLIC_DIR, relativo);

  // Impede sair da pasta public (ex.: /../server.js)
  if (!arquivo.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403).end("Acesso negado");
    return;
  }

  fs.readFile(arquivo, (erro, conteudo) => {
    if (erro) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado");
      return;
    }
    res.writeHead(200, {
      "Content-Type": TIPOS[path.extname(arquivo)] || "application/octet-stream",
    });
    res.end(conteudo);
  });
}

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://x");
    if (pathname === "/api/cartas") {
      if (req.method !== "GET") {
        return responderJson(res, 405, { error: "metodo_invalido", message: "Use GET." });
      }
      return buscarCartas(res);
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405).end();
      return;
    }
    servirArquivo(req, res);
  })
  .listen(PORT, () => console.log(`Site no ar em http://localhost:${PORT}`));
