import type {
  AvisoPrevio,
  MotivoRescisao,
  RescisaoErrors,
  RescisaoInput,
  RescisaoResult,
  VerbaRescisoria,
} from "@/types/rescisao.types"

/*
 * Cálculo de rescisão de contrato de trabalho CLT (valores brutos).
 *
 * Regras aplicadas:
 * - Saldo de salário: salário / 30 x dias trabalhados no mês do desligamento (máx. 30).
 * - Aviso prévio (Lei 12.506/2011): 30 dias + 3 dias por ano completo de serviço, até 90 dias,
 *   devido pelo empregador na dispensa sem justa causa e no acordo (art. 484-A, pela metade).
 *   No pedido de demissão o aviso devido pelo empregado é de 30 dias; se não cumprido, é descontado.
 *   Quando o aviso é trabalhado na dispensa, os dias além dos 30 trabalhados são indenizados.
 * - O aviso indenizado projeta o fim do contrato (art. 487, §1º, CLT) para 13º e férias.
 * - 13º proporcional: 1/12 por mês do ano com 15 dias ou mais trabalhados (não devido na justa causa).
 * - Férias proporcionais + 1/3: 1/12 por mês do período aquisitivo em curso, fração de 15 dias conta
 *   como mês (não devidas na justa causa — Súmula 171 do TST).
 * - Férias vencidas + 1/3: sempre devidas.
 * - FGTS: depósito de 8% sobre saldo de salário, aviso indenizado e 13º; multa de 40% (sem justa causa)
 *   ou 20% (acordo) sobre o saldo total; saque de 100% (sem justa causa) ou 80% (acordo).
 */

export const MOTIVOS: Record<MotivoRescisao, string> = {
  sem_justa_causa: "Dispensa sem justa causa",
  pedido_demissao: "Pedido de demissão",
  justa_causa: "Dispensa por justa causa",
  acordo: "Acordo entre as partes (art. 484-A)",
}

export const AVISOS: Record<AvisoPrevio, string> = {
  trabalhado: "Trabalhado",
  indenizado: "Indenizado",
  nao_cumprido: "Não cumprido / dispensado",
}

/** Opções de aviso prévio que fazem sentido para cada motivo. */
export const AVISOS_POR_MOTIVO: Record<MotivoRescisao, AvisoPrevio[]> = {
  sem_justa_causa: ["indenizado", "trabalhado"],
  pedido_demissao: ["trabalhado", "nao_cumprido"],
  justa_causa: [],
  acordo: ["indenizado", "trabalhado"],
}

const FGTS_ALIQUOTA = 0.08

type Data = { ano: number; mes: number; dia: number } // mes: 1-12

function parseData(valor: string): Data | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor)
  if (!match) return null
  const [ano, mes, dia] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const d = new Date(Date.UTC(ano, mes - 1, dia))
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null
  return { ano, mes, dia }
}

function toUtc(d: Data): number {
  return Date.UTC(d.ano, d.mes - 1, d.dia)
}

function fromUtc(ms: number): Data {
  const d = new Date(ms)
  return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() }
}

function formatIso(d: Data): string {
  return `${d.ano}-${String(d.mes).padStart(2, "0")}-${String(d.dia).padStart(2, "0")}`
}

const DIA_MS = 86_400_000

function addDias(d: Data, dias: number): Data {
  return fromUtc(toUtc(d) + dias * DIA_MS)
}

function diasEntre(inicio: Data, fim: Data): number {
  return Math.round((toUtc(fim) - toUtc(inicio)) / DIA_MS)
}

function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

/** Soma meses mantendo o dia, ajustando para o último dia do mês quando necessário. */
function addMeses(d: Data, meses: number): Data {
  const total = d.ano * 12 + (d.mes - 1) + meses
  const ano = Math.floor(total / 12)
  const mes = (total % 12) + 1
  return { ano, mes, dia: Math.min(d.dia, ultimoDiaDoMes(ano, mes)) }
}

function comparar(a: Data, b: Data): number {
  return toUtc(a) - toUtc(b)
}

/** Anos completos de serviço entre a admissão e a data informada. */
function anosCompletos(admissao: Data, fim: Data): number {
  let anos = fim.ano - admissao.ano
  if (fim.mes < admissao.mes || (fim.mes === admissao.mes && fim.dia < admissao.dia)) anos--
  return Math.max(0, anos)
}

/**
 * Meses (avos) entre início e fim, ambos inclusivos: cada mês completo conta 1 e a fração
 * final de 15 dias ou mais também conta 1.
 */
function avosPeriodo(inicio: Data, fim: Data): number {
  if (comparar(fim, inicio) < 0) return 0
  let meses = 0
  let cursor = inicio
  for (;;) {
    const proximo = addMeses(inicio, meses + 1)
    if (comparar(addDias(proximo, -1), fim) > 0) break
    meses++
    cursor = proximo
  }
  const restante = diasEntre(cursor, fim) + 1
  if (restante >= 15) meses++
  return meses
}

/** Avos de 13º: meses do ano civil com 15 dias ou mais de trabalho, do ano do desligamento até a data projetada. */
function avosDecimoTerceiro(admissao: Data, desligamento: Data, fimProjetado: Data): number {
  let avos = 0
  for (let ano = desligamento.ano; ano <= fimProjetado.ano; ano++) {
    for (let mes = 1; mes <= 12; mes++) {
      const inicioMes: Data = { ano, mes, dia: 1 }
      const fimMes: Data = { ano, mes, dia: ultimoDiaDoMes(ano, mes) }
      const inicio = comparar(admissao, inicioMes) > 0 ? admissao : inicioMes
      const fim = comparar(fimProjetado, fimMes) < 0 ? fimProjetado : fimMes
      if (comparar(fim, inicio) < 0) continue
      if (diasEntre(inicio, fim) + 1 >= 15) avos++
    }
  }
  return avos
}

/** Avos de férias proporcionais no período aquisitivo em curso na data projetada. */
function avosFeriasProporcionais(admissao: Data, fimProjetado: Data): number {
  const anos = anosCompletos(admissao, fimProjetado)
  const inicioPeriodo = addMeses(admissao, anos * 12)
  return Math.min(12, avosPeriodo(inicioPeriodo, fimProjetado))
}

/** Dias de aviso prévio proporcional (Lei 12.506/2011). */
export function diasAvisoProporcional(anos: number): number {
  return Math.min(90, 30 + 3 * Math.max(0, anos))
}

function arredondar(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`
}

/** Valida os dados de entrada; retorna um objeto vazio quando estão corretos. */
export function validarRescisao(input: RescisaoInput): RescisaoErrors {
  const erros: RescisaoErrors = {}
  if (!Number.isFinite(input.salario) || input.salario <= 0) {
    erros.salario = "Informe um salário maior que zero"
  }
  const admissao = parseData(input.dataAdmissao)
  const desligamento = parseData(input.dataDesligamento)
  if (!admissao) erros.dataAdmissao = "Informe uma data de admissão válida"
  if (!desligamento) erros.dataDesligamento = "Informe uma data de desligamento válida"
  if (admissao && desligamento && comparar(desligamento, admissao) < 0) {
    erros.dataDesligamento = "O desligamento deve ser na data de admissão ou depois dela"
  }
  if (!Number.isInteger(input.feriasVencidas) || input.feriasVencidas < 0 || input.feriasVencidas > 2) {
    erros.feriasVencidas = "Informe de 0 a 2 períodos de férias vencidas"
  }
  if (input.saldoFgts !== undefined && (!Number.isFinite(input.saldoFgts) || input.saldoFgts < 0)) {
    erros.saldoFgts = "O saldo do FGTS não pode ser negativo"
  }
  return erros
}

/** Estimativa do saldo de FGTS: 8% do salário por mês de contrato (sem rendimentos nem 13º). */
export function estimarSaldoFgts(salario: number, dataAdmissao: string, dataDesligamento: string): number {
  const admissao = parseData(dataAdmissao)
  const desligamento = parseData(dataDesligamento)
  if (!admissao || !desligamento || comparar(desligamento, admissao) < 0 || salario <= 0) return 0
  return arredondar(salario * FGTS_ALIQUOTA * avosPeriodo(admissao, desligamento))
}

export function calcularRescisao(input: RescisaoInput): RescisaoResult {
  const erros = validarRescisao(input)
  if (Object.keys(erros).length > 0) {
    throw new Error(Object.values(erros).join("; "))
  }

  const admissao = parseData(input.dataAdmissao)!
  const desligamento = parseData(input.dataDesligamento)!
  const { salario, motivo } = input
  const salarioDia = salario / 30
  const anos = anosCompletos(admissao, desligamento)

  const avisoPermitido = AVISOS_POR_MOTIVO[motivo]
  const aviso: AvisoPrevio | null = avisoPermitido.length === 0
    ? null
    : avisoPermitido.includes(input.avisoPrevio) ? input.avisoPrevio : avisoPermitido[0]

  // Aviso prévio
  let diasAviso = 0
  let diasAvisoIndenizado = 0
  let diasAvisoDescontado = 0
  if (motivo === "sem_justa_causa" || motivo === "acordo") {
    diasAviso = diasAvisoProporcional(anos)
    // Trabalhado: o empregado cumpre 30 dias e os dias proporcionais excedentes são indenizados.
    const diasDevidos = aviso === "trabalhado" ? diasAviso - 30 : diasAviso
    diasAvisoIndenizado = motivo === "acordo" ? Math.floor(diasDevidos / 2) : diasDevidos
  } else if (motivo === "pedido_demissao") {
    diasAviso = 30
    if (aviso === "nao_cumprido") diasAvisoDescontado = 30
  }

  const fimProjetado = addDias(desligamento, diasAvisoIndenizado)
  const verbas: VerbaRescisoria[] = []

  // Saldo de salário
  const diasSaldo = Math.min(30, desligamento.dia)
  const saldoSalario = arredondar(salarioDia * diasSaldo)
  verbas.push({
    id: "saldo_salario",
    descricao: "Saldo de salário",
    detalhe: plural(diasSaldo, "dia trabalhado", "dias trabalhados") + " no mês",
    valor: saldoSalario,
    tipo: "provento",
  })

  const valorAvisoIndenizado = arredondar(salarioDia * diasAvisoIndenizado)
  if (diasAvisoIndenizado > 0) {
    verbas.push({
      id: "aviso_indenizado",
      descricao: "Aviso prévio indenizado",
      detalhe: motivo === "acordo"
        ? `Metade de ${plural(aviso === "trabalhado" ? diasAviso - 30 : diasAviso, "dia", "dias")} (acordo)`
        : aviso === "trabalhado"
          ? `${plural(diasAvisoIndenizado, "dia proporcional", "dias proporcionais")} além dos 30 trabalhados`
          : plural(diasAvisoIndenizado, "dia", "dias") + ` (30 + 3 por ano completo: ${plural(anos, "ano", "anos")})`,
      valor: valorAvisoIndenizado,
      tipo: "provento",
    })
  }

  let decimoTerceiro = 0
  if (motivo !== "justa_causa") {
    const avos = avosDecimoTerceiro(admissao, desligamento, fimProjetado)
    decimoTerceiro = arredondar((salario / 12) * avos)
    verbas.push({
      id: "decimo_terceiro",
      descricao: "13º salário proporcional",
      detalhe: `${avos}/12 avos`,
      valor: decimoTerceiro,
      tipo: "provento",
    })
  }

  if (input.feriasVencidas > 0) {
    const ferias = arredondar(salario * input.feriasVencidas)
    verbas.push({
      id: "ferias_vencidas",
      descricao: "Férias vencidas",
      detalhe: plural(input.feriasVencidas, "período", "períodos"),
      valor: ferias,
      tipo: "provento",
    })
    verbas.push({
      id: "terco_ferias_vencidas",
      descricao: "1/3 constitucional sobre férias vencidas",
      detalhe: "1/3 das férias vencidas",
      valor: arredondar(ferias / 3),
      tipo: "provento",
    })
  }

  if (motivo !== "justa_causa") {
    const avos = avosFeriasProporcionais(admissao, fimProjetado)
    const ferias = arredondar((salario / 12) * avos)
    verbas.push({
      id: "ferias_proporcionais",
      descricao: "Férias proporcionais",
      detalhe: `${avos}/12 avos`,
      valor: ferias,
      tipo: "provento",
    })
    verbas.push({
      id: "terco_ferias_proporcionais",
      descricao: "1/3 constitucional sobre férias proporcionais",
      detalhe: "1/3 das férias proporcionais",
      valor: arredondar(ferias / 3),
      tipo: "provento",
    })
  }

  if (diasAvisoDescontado > 0) {
    verbas.push({
      id: "desconto_aviso",
      descricao: "Desconto do aviso prévio não cumprido",
      detalhe: plural(diasAvisoDescontado, "dia", "dias") + " (art. 487, §2º, CLT)",
      valor: arredondar(salarioDia * diasAvisoDescontado),
      tipo: "desconto",
    })
  }

  const totalProventos = arredondar(verbas.filter(v => v.tipo === "provento").reduce((s, v) => s + v.valor, 0))
  const totalDescontos = arredondar(verbas.filter(v => v.tipo === "desconto").reduce((s, v) => s + v.valor, 0))
  // O desconto do aviso não pode deixar o empregado com valor negativo a receber.
  const totalLiquido = Math.max(0, arredondar(totalProventos - totalDescontos))

  // FGTS
  const saldoEstimado = input.saldoFgts === undefined
  const saldoInformado = saldoEstimado
    ? estimarSaldoFgts(salario, input.dataAdmissao, input.dataDesligamento)
    : arredondar(input.saldoFgts!)
  const depositoRescisao = arredondar((saldoSalario + valorAvisoIndenizado + decimoTerceiro) * FGTS_ALIQUOTA)
  const percentualMulta = motivo === "sem_justa_causa" ? 40 : motivo === "acordo" ? 20 : 0
  const multa = arredondar(((saldoInformado + depositoRescisao) * percentualMulta) / 100)
  const percentualSaque = motivo === "sem_justa_causa" ? 100 : motivo === "acordo" ? 80 : 0
  const valorSaque = arredondar(((saldoInformado + depositoRescisao) * percentualSaque) / 100)

  return {
    verbas,
    totalProventos,
    totalDescontos,
    totalLiquido,
    diasAvisoPrevio: diasAviso,
    diasAvisoIndenizado,
    dataProjetada: formatIso(fimProjetado),
    anosCompletos: anos,
    fgts: {
      saldoInformado,
      saldoEstimado,
      depositoRescisao,
      percentualMulta,
      multa,
      percentualSaque,
      valorSaque,
    },
    seguroDesemprego: motivo === "sem_justa_causa",
    totalAReceber: arredondar(totalLiquido + multa),
  }
}
