import { describe, expect, it } from "vitest"
import { calcularRescisao, diasAvisoProporcional, estimarSaldoFgts, validarRescisao } from "./rescisao"
import type { RescisaoInput } from "@/types/rescisao.types"

function valor(result: ReturnType<typeof calcularRescisao>, id: string): number | undefined {
  return result.verbas.find(v => v.id === id)?.valor
}

const base: RescisaoInput = {
  salario: 3000,
  dataAdmissao: "2022-03-01",
  dataDesligamento: "2025-06-15",
  motivo: "sem_justa_causa",
  avisoPrevio: "indenizado",
  feriasVencidas: 0,
  saldoFgts: 5000,
}

describe("diasAvisoProporcional", () => {
  it("soma 3 dias por ano completo e limita a 90 dias", () => {
    expect(diasAvisoProporcional(0)).toBe(30)
    expect(diasAvisoProporcional(1)).toBe(33)
    expect(diasAvisoProporcional(19)).toBe(87)
    expect(diasAvisoProporcional(20)).toBe(90)
    expect(diasAvisoProporcional(25)).toBe(90)
  })
})

describe("calcularRescisao", () => {
  it("dispensa sem justa causa com aviso indenizado projeta 13º e férias", () => {
    const r = calcularRescisao(base)

    expect(r.anosCompletos).toBe(3)
    expect(r.diasAvisoPrevio).toBe(39)
    expect(r.diasAvisoIndenizado).toBe(39)
    expect(r.dataProjetada).toBe("2025-07-24")

    expect(valor(r, "saldo_salario")).toBe(1500)
    expect(valor(r, "aviso_indenizado")).toBe(3900)
    expect(valor(r, "decimo_terceiro")).toBe(1750)
    expect(valor(r, "ferias_proporcionais")).toBe(1250)
    expect(valor(r, "terco_ferias_proporcionais")).toBe(416.67)
    expect(r.totalProventos).toBe(8816.67)
    expect(r.totalDescontos).toBe(0)

    expect(r.fgts.depositoRescisao).toBe(572)
    expect(r.fgts.percentualMulta).toBe(40)
    expect(r.fgts.multa).toBe(2228.8)
    expect(r.fgts.valorSaque).toBe(5572)
    expect(r.seguroDesemprego).toBe(true)
    expect(r.totalAReceber).toBe(11045.47)
  })

  it("dispensa sem justa causa com aviso trabalhado indeniza só os dias proporcionais", () => {
    const r = calcularRescisao({ ...base, dataAdmissao: "2023-01-10", avisoPrevio: "trabalhado" })

    expect(r.diasAvisoPrevio).toBe(36)
    expect(r.diasAvisoIndenizado).toBe(6)
    expect(valor(r, "aviso_indenizado")).toBe(600)
    expect(r.dataProjetada).toBe("2025-06-21")
  })

  it("pedido de demissão sem cumprir aviso desconta 30 dias e não tem multa do FGTS", () => {
    const r = calcularRescisao({
      ...base,
      dataAdmissao: "2025-01-10",
      dataDesligamento: "2025-04-20",
      motivo: "pedido_demissao",
      avisoPrevio: "nao_cumprido",
    })

    expect(r.diasAvisoIndenizado).toBe(0)
    expect(valor(r, "aviso_indenizado")).toBeUndefined()
    expect(valor(r, "saldo_salario")).toBe(2000)
    expect(valor(r, "decimo_terceiro")).toBe(1000)
    expect(valor(r, "ferias_proporcionais")).toBe(750)
    expect(valor(r, "terco_ferias_proporcionais")).toBe(250)
    expect(valor(r, "desconto_aviso")).toBe(3000)
    expect(r.totalProventos).toBe(4000)
    expect(r.totalLiquido).toBe(1000)
    expect(r.fgts.multa).toBe(0)
    expect(r.fgts.valorSaque).toBe(0)
    expect(r.seguroDesemprego).toBe(false)
  })

  it("justa causa paga apenas saldo de salário e férias vencidas", () => {
    const r = calcularRescisao({
      ...base,
      salario: 2000,
      dataAdmissao: "2020-05-01",
      dataDesligamento: "2024-10-31",
      motivo: "justa_causa",
      feriasVencidas: 1,
    })

    expect(r.verbas.map(v => v.id)).toEqual(["saldo_salario", "ferias_vencidas", "terco_ferias_vencidas"])
    expect(valor(r, "saldo_salario")).toBe(2000)
    expect(r.totalProventos).toBe(4666.67)
    expect(r.fgts.multa).toBe(0)
    expect(r.fgts.valorSaque).toBe(0)
  })

  it("acordo paga metade do aviso, multa de 20% e libera saque de 80%", () => {
    const r = calcularRescisao({
      ...base,
      salario: 4000,
      dataAdmissao: "2015-01-01",
      dataDesligamento: "2025-01-31",
      motivo: "acordo",
      saldoFgts: 10000,
    })

    expect(r.diasAvisoPrevio).toBe(60)
    expect(r.diasAvisoIndenizado).toBe(30)
    expect(valor(r, "aviso_indenizado")).toBe(4000)
    expect(valor(r, "saldo_salario")).toBe(4000)
    expect(r.dataProjetada).toBe("2025-03-02")
    expect(valor(r, "decimo_terceiro")).toBe(666.67)
    expect(valor(r, "ferias_proporcionais")).toBe(666.67)
    expect(r.fgts.depositoRescisao).toBe(693.33)
    expect(r.fgts.percentualMulta).toBe(20)
    expect(r.fgts.multa).toBe(2138.67)
    expect(r.fgts.valorSaque).toBe(8554.66)
    expect(r.seguroDesemprego).toBe(false)
  })

  it("estima o saldo do FGTS quando ele não é informado", () => {
    const r = calcularRescisao({ ...base, saldoFgts: undefined })

    expect(r.fgts.saldoEstimado).toBe(true)
    expect(r.fgts.saldoInformado).toBe(estimarSaldoFgts(3000, "2022-03-01", "2025-06-15"))
    // 39 meses completos + 15 dias = 40 meses x 8% x 3000
    expect(r.fgts.saldoInformado).toBe(9600)
  })

  it("lança erro com dados inválidos", () => {
    expect(() => calcularRescisao({ ...base, salario: 0 })).toThrow()
  })
})

describe("validarRescisao", () => {
  it("aceita dados válidos", () => {
    expect(validarRescisao(base)).toEqual({})
  })

  it("rejeita desligamento anterior à admissão e datas inexistentes", () => {
    expect(validarRescisao({ ...base, dataDesligamento: "2021-01-01" }).dataDesligamento).toBeDefined()
    expect(validarRescisao({ ...base, dataAdmissao: "2025-02-30" }).dataAdmissao).toBeDefined()
  })

  it("rejeita salário, férias vencidas e saldo de FGTS inválidos", () => {
    const erros = validarRescisao({ ...base, salario: -1, feriasVencidas: 3, saldoFgts: -10 })
    expect(Object.keys(erros).sort()).toEqual(["feriasVencidas", "salario", "saldoFgts"])
  })
})
