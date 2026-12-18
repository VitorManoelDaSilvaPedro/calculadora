import { useState } from "react"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import CurrencyInput from "react-currency-input-field"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AVISOS, AVISOS_POR_MOTIVO, MOTIVOS, calcularRescisao, estimarSaldoFgts, validarRescisao } from "@/lib/rescisao"
import type { AvisoPrevio, MotivoRescisao, RescisaoErrors, RescisaoInput, RescisaoResult } from "@/types/rescisao.types"

interface RescisaoFormProps {
  onCalculate: (result: RescisaoResult, input: RescisaoInput) => void
}

const currencyClass =
  "flex h-12 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"

const formatBRL = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

export function RescisaoForm({ onCalculate }: RescisaoFormProps) {
  const [salario, setSalario] = useState<number>(3000)
  const [dataAdmissao, setDataAdmissao] = useState("")
  const [dataDesligamento, setDataDesligamento] = useState("")
  const [motivo, setMotivo] = useState<MotivoRescisao>("sem_justa_causa")
  const [avisoPrevio, setAvisoPrevio] = useState<AvisoPrevio>("indenizado")
  const [feriasVencidas, setFeriasVencidas] = useState(0)
  const [saldoFgts, setSaldoFgts] = useState<string | undefined>(undefined)
  const [errors, setErrors] = useState<RescisaoErrors>({})

  const avisosDisponiveis = AVISOS_POR_MOTIVO[motivo]
  const saldoFgtsNumero = saldoFgts === undefined || saldoFgts === "" ? undefined : Number(saldoFgts.replace(",", "."))
  const estimativaFgts = estimarSaldoFgts(salario, dataAdmissao, dataDesligamento)

  const handleMotivo = (novo: MotivoRescisao) => {
    setMotivo(novo)
    const opcoes = AVISOS_POR_MOTIVO[novo]
    if (opcoes.length > 0 && !opcoes.includes(avisoPrevio)) setAvisoPrevio(opcoes[0])
  }

  const handleCalculate = () => {
    const input: RescisaoInput = {
      salario,
      dataAdmissao,
      dataDesligamento,
      motivo,
      avisoPrevio,
      feriasVencidas,
      saldoFgts: saldoFgtsNumero,
    }
    const novosErros = validarRescisao(input)
    setErrors(novosErros)
    if (Object.keys(novosErros).length > 0) return
    onCalculate(calcularRescisao(input), input)
  }

  const errorClass = (campo: keyof RescisaoErrors) =>
    errors[campo] ? "border-red-500 focus:ring-red-500" : ""

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary-dark">Informe os dados do contrato</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>Motivo da rescisão</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Motivo da rescisão">
            {(Object.keys(MOTIVOS) as MotivoRescisao[]).map(opcao => (
              <button
                key={opcao}
                type="button"
                role="radio"
                aria-checked={motivo === opcao}
                onClick={() => handleMotivo(opcao)}
                className={cn(
                  "h-12 rounded-md border px-4 text-sm font-medium text-left transition-colors",
                  motivo === opcao
                    ? "border-primary bg-primary-light text-primary-dark"
                    : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
                )}
              >
                {MOTIVOS[opcao]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="salario"><FontAwesomeIcon icon="money-bill" className="mr-2" />Último salário bruto</Label>
            <CurrencyInput
              id="salario"
              className={cn(currencyClass, errorClass("salario"))}
              prefix="R$ "
              decimalsLimit={2}
              decimalSeparator=","
              groupSeparator="."
              value={salario}
              onValueChange={(value) => {
                setSalario(Number(value?.replace(",", ".")) || 0)
                setErrors(prev => ({ ...prev, salario: undefined }))
              }}
            />
            {errors.salario && <p className="text-xs text-red-500">{errors.salario}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dataAdmissao"><FontAwesomeIcon icon="calendar-days" className="mr-2" />Data de admissão</Label>
            <Input
              id="dataAdmissao"
              type="date"
              value={dataAdmissao}
              onChange={(e) => {
                setDataAdmissao(e.target.value)
                setErrors(prev => ({ ...prev, dataAdmissao: undefined }))
              }}
              className={errorClass("dataAdmissao")}
            />
            {errors.dataAdmissao && <p className="text-xs text-red-500">{errors.dataAdmissao}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dataDesligamento"><FontAwesomeIcon icon="calendar-days" className="mr-2" />Data de desligamento</Label>
            <Input
              id="dataDesligamento"
              type="date"
              value={dataDesligamento}
              onChange={(e) => {
                setDataDesligamento(e.target.value)
                setErrors(prev => ({ ...prev, dataDesligamento: undefined }))
              }}
              className={errorClass("dataDesligamento")}
            />
            {errors.dataDesligamento && <p className="text-xs text-red-500">{errors.dataDesligamento}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="avisoPrevio">Aviso prévio</Label>
            {avisosDisponiveis.length > 0 ? (
              <select
                id="avisoPrevio"
                value={avisoPrevio}
                onChange={(e) => setAvisoPrevio(e.target.value as AvisoPrevio)}
                className="flex h-12 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {avisosDisponiveis.map(opcao => (
                  <option key={opcao} value={opcao}>{AVISOS[opcao]}</option>
                ))}
              </select>
            ) : (
              <p className="flex h-12 items-center text-sm text-gray-500">Não se aplica na justa causa</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="feriasVencidas">Férias vencidas não gozadas</Label>
            <select
              id="feriasVencidas"
              value={feriasVencidas}
              onChange={(e) => setFeriasVencidas(Number(e.target.value))}
              className="flex h-12 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value={0}>Nenhum período</option>
              <option value={1}>1 período</option>
              <option value={2}>2 períodos</option>
            </select>
            {errors.feriasVencidas && <p className="text-xs text-red-500">{errors.feriasVencidas}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="saldoFgts"><FontAwesomeIcon icon="coins" className="mr-2" />Saldo do FGTS (opcional)</Label>
            <CurrencyInput
              id="saldoFgts"
              className={cn(currencyClass, errorClass("saldoFgts"))}
              prefix="R$ "
              decimalsLimit={2}
              decimalSeparator=","
              groupSeparator="."
              placeholder={estimativaFgts > 0 ? `Estimado: ${formatBRL(estimativaFgts)}` : "Deixe vazio para estimar"}
              value={saldoFgts}
              onValueChange={(value) => {
                setSaldoFgts(value)
                setErrors(prev => ({ ...prev, saldoFgts: undefined }))
              }}
            />
            {errors.saldoFgts && <p className="text-xs text-red-500">{errors.saldoFgts}</p>}
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Consulte o saldo do FGTS no app FGTS para um resultado mais preciso. Sem ele, estimamos 8% do salário
          por mês de contrato, sem rendimentos.
        </p>

        <Button className="w-full" onClick={handleCalculate}>
          <FontAwesomeIcon icon="calculator" className="mr-2" />
          Calcular rescisão
        </Button>
      </CardContent>
    </Card>
  )
}
