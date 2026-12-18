import { describe, expect, it } from "vitest"
import { calcularRescisao, validarRescisao } from "./rescisao"
import type { RescisaoInput } from "@/types/rescisao.types"

const base = (p: Partial<RescisaoInput>): RescisaoInput => ({
  salario: 3000,
  dataAdmissao: "2020-01-10",
  dataDesligamento: "2026-03-20",
  motivo: "sem_justa_causa",
  avisoPrevio: "indenizado",
  feriasVencidas: 0,
  saldoFgts: 0,
  ...p,
})
const verba = (r: ReturnType<typeof calcularRescisao>, id: string) => r.verbas.find(v => v.id === id)?.valor ?? 0

describe("adversarial: saldo de salário", () => {
  it("admissão no mesmo mês do desligamento conta só os dias trabalhados", () => {
    // trabalhou de 10/03 a 20/03 = 11 dias -> 3000/30*11 = 1100
    const r = calcularRescisao(base({ dataAdmissao: "2026-03-10", dataDesligamento: "2026-03-20", motivo: "pedido_demissao", avisoPrevio: "trabalhado" }))
    expect(verba(r, "saldo_salario")).toBe(1100)
  })
  it("admissão e desligamento no mesmo dia = 1 dia de saldo", () => {
    const r = calcularRescisao(base({ dataAdmissao: "2026-03-20", dataDesligamento: "2026-03-20", motivo: "pedido_demissao", avisoPrevio: "trabalhado" }))
    expect(verba(r, "saldo_salario")).toBe(100)
  })
  it("dia 31 limita a 30 dias", () => {
    const r = calcularRescisao(base({ dataDesligamento: "2026-01-31" }))
    expect(verba(r, "saldo_salario")).toBe(3000)
  })
})

describe("adversarial: férias com período completado na projeção do aviso", () => {
  it("período aquisitivo que se completa durante o aviso indenizado é pago integral + proporcional", () => {
    // adm 01/01/2025, desligado 20/12/2025, aviso 30d indenizado -> projeção 19/01/2026
    // período 01/01/2025-31/12/2025 completo (12/12) + 1/12 do novo período = 13/12
    const r = calcularRescisao(base({ salario: 1200, dataAdmissao: "2025-01-01", dataDesligamento: "2025-12-20" }))
    const ferias = verba(r, "ferias_proporcionais") + verba(r, "ferias_vencidas")
    expect(ferias).toBe(1300)
  })
})

describe("adversarial: acordo (art. 484-A)", () => {
  it("metade do aviso de 33 dias = 16,5 dias (sem perder meio dia)", () => {
    // 1 ano completo -> 33 dias; metade = 16,5 dias -> 3000/30*16,5 = 1650
    const r = calcularRescisao(base({ motivo: "acordo", dataAdmissao: "2025-01-10", dataDesligamento: "2026-03-20" }))
    expect(verba(r, "aviso_indenizado")).toBe(1650)
  })
})

describe("adversarial: entradas inválidas / limites", () => {
  it("rejeita NaN, Infinity, negativos e datas impossíveis", () => {
    expect(validarRescisao(base({ salario: NaN })).salario).toBeTruthy()
    expect(validarRescisao(base({ salario: Infinity })).salario).toBeTruthy()
    expect(validarRescisao(base({ saldoFgts: -1 })).saldoFgts).toBeTruthy()
    expect(validarRescisao(base({ dataDesligamento: "2026-02-30" })).dataDesligamento).toBeTruthy()
    expect(validarRescisao(base({ dataDesligamento: "<script>" })).dataDesligamento).toBeTruthy()
    expect(validarRescisao(base({ dataAdmissao: "0050-01-01" })).dataAdmissao).toBeTruthy()
    expect(validarRescisao(base({ feriasVencidas: 1.5 })).feriasVencidas).toBeTruthy()
  })
  it("salário gigantesco não produz Infinity/NaN no resultado", () => {
    const r = calcularRescisao(base({ salario: 1e307, feriasVencidas: 2 }))
    for (const v of [r.totalProventos, r.totalLiquido, r.totalAReceber, r.fgts.multa]) expect(Number.isFinite(v)).toBe(true)
  })
  it("motivo inválido vindo de fora do tipo não quebra silenciosamente", () => {
    expect(() => calcularRescisao(base({ motivo: "xyz" as never }))).toThrow()
  })
})

describe("adversarial: consistência", () => {
  it("justa causa: só saldo + férias vencidas, sem FGTS/multa/seguro", () => {
    const r = calcularRescisao(base({ motivo: "justa_causa", feriasVencidas: 1 }))
    expect(r.verbas.map(v => v.id).sort()).toEqual(["ferias_vencidas", "saldo_salario", "terco_ferias_vencidas"])
    expect(r.fgts.multa).toBe(0); expect(r.fgts.valorSaque).toBe(0); expect(r.seguroDesemprego).toBe(false)
  })
  it("pedido de demissão com aviso não cumprido não fica negativo", () => {
    const r = calcularRescisao(base({ motivo: "pedido_demissao", avisoPrevio: "nao_cumprido", dataAdmissao: "2026-03-01", dataDesligamento: "2026-03-02" }))
    expect(r.totalLiquido).toBeGreaterThanOrEqual(0)
  })
  it("13º com projeção atravessando o ano não ultrapassa 12/12 no ano corrente", () => {
    const r = calcularRescisao(base({ dataDesligamento: "2026-12-20", dataAdmissao: "2010-01-10" }))
    // 12/12 de 2026 + 2/12 de 2027 (aviso 78 dias -> 07/03/2027) = 14 avos em dinheiro
    expect(verba(r, "decimo_terceiro")).toBe(3500)
  })
})
