// Custo mensal = taxa i (ao mês) que resolve:
//   valor financiado = parcela × (1 − (1 + i)^−n) ÷ i
// em que:
//   valor financiado = credit_amount − entry_amount
//   parcela          = outstanding_balance ÷ installments
//   n                = installments
//
// Retorna a taxa como fração (0,00077 = 0,077% ao mês), 0 quando o saldo
// devedor é menor ou igual ao valor financiado, ou null se faltarem dados.
export function custoMensal(carta) {
  const credito = Number(carta?.credit_amount);
  const entrada = Number(carta?.entry_amount);
  const saldo = Number(carta?.outstanding_balance);
  const n = Number(carta?.installments);

  if (![credito, entrada, saldo, n].every(Number.isFinite) || n <= 0) return null;

  const financiado = credito - entrada;
  if (saldo <= financiado) return 0;
  if (financiado <= 0) return null; // há dívida, mas nada foi financiado: taxa indefinida

  const parcela = saldo / n;
  // 1 − (1 + i)^−n, calculado com expm1/log1p para não perder precisão com i muito pequeno
  const f = (i) => (parcela * -Math.expm1(-n * Math.log1p(i))) / i - financiado;

  // f é decrescente em i; f(0+) = saldo − financiado > 0. Procura um teto com f < 0.
  let lo = 1e-12;
  let hi = 0.01;
  while (f(hi) > 0 && hi < 1000) hi *= 2;

  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
