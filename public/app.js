import { custoMensal } from "./custo.js";

const conteudo = document.getElementById("conteudo");
const botoesOrdem = document.querySelectorAll("[data-ordem]");
const botaoSortear = document.getElementById("sortear");

// Cada chamada da API faz um sorteio novo, então guardamos a resposta
// e reordenamos aqui, sem chamar a API de novo.
let cartas = [];
let ordem = "entrada";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const CATEGORIAS = { REAL_ESTATE: "Imóvel", VEHICLE: "Veículo" };

const criterios = {
  entrada: (a, b) => a.entry_amount - b.entry_amount,
  credito: (a, b) => b.credit_amount - a.credit_amount,
  custo: (a, b) => {
    // cartas sem custo calculável vão para o fim
    if (a.custo === null && b.custo === null) return 0;
    if (a.custo === null) return 1;
    if (b.custo === null) return -1;
    return a.custo - b.custo;
  },
};

function formatarCusto(custo) {
  if (custo === null) return "Indisponível";
  if (custo === 0) return "0% ao mês";
  const pct = (custo * 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
  return `${pct}% ao mês`;
}

// Só aceita links https, para nunca montar um link "javascript:"
function linkSeguro(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function campo(rotulo, valor, destacar) {
  const grupo = document.createElement("div");
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");
  dt.textContent = rotulo;
  dd.textContent = valor;
  if (destacar) dd.className = "destaque";
  grupo.append(dt, dd);
  return grupo;
}

function criarCarta(c) {
  const li = document.createElement("li");
  li.className = "carta";

  const info = document.createElement("div");
  const tipo = document.createElement("p");
  tipo.className = "tipo";
  tipo.textContent = CATEGORIAS[c.category] ?? c.category;
  const adm = document.createElement("p");
  adm.className = "adm";
  adm.textContent = c.administrator;

  const dl = document.createElement("dl");
  dl.append(
    campo("Crédito", brl.format(c.credit_amount), ordem === "credito"),
    campo("Entrada", brl.format(c.entry_amount), ordem === "entrada"),
    campo("Parcelas", `${c.installments}x de ${brl.format(c.installment_amount)}`, false),
    campo("Saldo devedor", brl.format(c.outstanding_balance), false),
    campo("Custo mensal", formatarCusto(c.custo), ordem === "custo")
  );
  info.append(tipo, adm, dl);
  li.append(info);

  const href = linkSeguro(c.url);
  if (href) {
    const a = document.createElement("a");
    a.className = "link";
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "Ver carta";
    li.append(a);
  }
  return li;
}

function mostrarAviso(mensagem, comTentarDeNovo) {
  conteudo.replaceChildren();
  const div = document.createElement("div");
  div.className = "aviso";
  const p = document.createElement("p");
  p.textContent = mensagem;
  div.append(p);
  if (comTentarDeNovo) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Tentar de novo";
    b.addEventListener("click", carregar);
    div.append(b);
  }
  conteudo.append(div);
}

function desenhar() {
  botoesOrdem.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ordem === ordem)));
  if (!cartas.length) {
    mostrarAviso("Nenhuma carta à venda no momento. Tente sortear de novo.", true);
    return;
  }
  const lista = document.createElement("ol");
  [...cartas].sort(criterios[ordem]).forEach((c) => lista.append(criarCarta(c)));
  conteudo.replaceChildren(lista);
}

async function carregar() {
  botaoSortear.disabled = true;
  mostrarAviso("Carregando cartas…", false);
  try {
    const resposta = await fetch("/api/cartas");
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      let msg = dados.message || "Não foi possível carregar as cartas.";
      if (resposta.status === 429) {
        const s = resposta.headers.get("Retry-After");
        msg = `Muitas chamadas seguidas. Aguarde${s ? ` ${s} segundos` : " um instante"} e tente de novo.`;
      }
      mostrarAviso(msg, true);
      return;
    }

    cartas = (dados.cartas ?? []).map((c) => ({ ...c, custo: custoMensal(c) }));
    desenhar();
  } catch {
    mostrarAviso("Sem conexão com o servidor. Verifique sua internet e tente de novo.", true);
  } finally {
    botaoSortear.disabled = false;
  }
}

botoesOrdem.forEach((b) =>
  b.addEventListener("click", () => {
    ordem = b.dataset.ordem;
    if (cartas.length) desenhar();
  })
);
botaoSortear.addEventListener("click", carregar);

carregar();
