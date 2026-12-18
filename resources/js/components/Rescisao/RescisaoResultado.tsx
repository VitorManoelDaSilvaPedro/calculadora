import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { MOTIVOS } from "@/lib/rescisao"
import type { RescisaoInput, RescisaoResult } from "@/types/rescisao.types"

interface RescisaoResultadoProps {
  result: RescisaoResult
  input: RescisaoInput
}

const formatBRL = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

const formatData = (iso: string) => {
  const [ano, mes, dia] = iso.split("-")
  return `${dia}/${mes}/${ano}`
}

export function RescisaoResultado({ result, input }: RescisaoResultadoProps) {
  const { verbas, totalProventos, totalDescontos, totalLiquido, fgts } = result

  return (
    <Card className="bg-white">
      <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-8">
        <div className="text-center space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-black flex items-center justify-center gap-3">
            <FontAwesomeIcon icon="file-invoice-dollar" className="text-primary-dark" />
            Resultado da rescisão
          </h2>
          <p className="text-sm text-gray-500">{MOTIVOS[input.motivo]}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="text-center space-y-2">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Tempo de casa</p>
            <p className="text-xl font-bold text-black">
              {result.anosCompletos} {result.anosCompletos === 1 ? "ano completo" : "anos completos"}
            </p>
          </div>
          <div className="text-center space-y-2">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Aviso prévio</p>
            <p className="text-xl font-bold text-black">
              {result.diasAvisoPrevio > 0 ? `${result.diasAvisoPrevio} dias` : "Não se aplica"}
            </p>
          </div>
          <div className="text-center space-y-2">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Fim projetado do contrato</p>
            <p className="text-xl font-bold text-black">{formatData(result.dataProjetada)}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="py-3 pr-4 font-medium">Verba</th>
                <th className="py-3 pr-4 font-medium hidden sm:table-cell">Referência</th>
                <th className="py-3 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody>
              {verbas.map(verba => (
                <tr key={verba.id} className="border-b border-gray-100">
                  <td className="py-3 pr-4 text-black">
                    {verba.descricao}
                    <span className="block text-xs text-gray-500 sm:hidden">{verba.detalhe}</span>
                  </td>
                  <td className="py-3 pr-4 text-gray-500 hidden sm:table-cell">{verba.detalhe}</td>
                  <td className={cn(
                    "py-3 text-right font-semibold whitespace-nowrap",
                    verba.tipo === "desconto" ? "text-red-600" : "text-black"
                  )}>
                    {verba.tipo === "desconto" ? "− " : ""}{formatBRL(verba.valor)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="pt-4 pr-4 text-gray-500" colSpan={2}>Total de proventos</td>
                <td className="pt-4 text-right font-semibold whitespace-nowrap">{formatBRL(totalProventos)}</td>
              </tr>
              {totalDescontos > 0 && (
                <tr>
                  <td className="pt-2 pr-4 text-gray-500" colSpan={2}>Total de descontos</td>
                  <td className="pt-2 text-right font-semibold text-red-600 whitespace-nowrap">− {formatBRL(totalDescontos)}</td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>

        <div className="bg-primary-dark rounded-lg p-6 md:p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Verbas rescisórias (bruto)</p>
          <p className="text-3xl sm:text-4xl md:text-5xl font-bold text-white">{formatBRL(totalLiquido)}</p>
        </div>

        <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 space-y-4">
          <h3 className="text-lg font-semibold text-black flex items-center gap-2">
            <FontAwesomeIcon icon="coins" />
            FGTS
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Saldo {fgts.saldoEstimado ? "estimado" : "informado"}</dt>
              <dd className="font-semibold">{formatBRL(fgts.saldoInformado)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Depósito sobre as verbas da rescisão (8%)</dt>
              <dd className="font-semibold">{formatBRL(fgts.depositoRescisao)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Multa rescisória ({fgts.percentualMulta}%)</dt>
              <dd className="font-semibold text-green-600">{formatBRL(fgts.multa)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Saque liberado ({fgts.percentualSaque}% do saldo)</dt>
              <dd className="font-semibold">{formatBRL(fgts.valorSaque)}</dd>
            </div>
          </dl>
          <p className="text-sm text-gray-600">
            <FontAwesomeIcon icon={result.seguroDesemprego ? "circle-check" : "circle-xmark"} className={cn("mr-2", result.seguroDesemprego ? "text-green-600" : "text-gray-400")} />
            {result.seguroDesemprego
              ? "Este tipo de rescisão dá direito a solicitar o seguro-desemprego, se cumpridos os requisitos de carência."
              : "Este tipo de rescisão não dá direito ao seguro-desemprego."}
          </p>
        </div>

        <div className="text-center space-y-1">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Total estimado (verbas + multa do FGTS)</p>
          <p className="text-2xl font-bold text-black">{formatBRL(result.totalAReceber)}</p>
        </div>

        <p className="text-xs text-gray-500 leading-relaxed">
          Simulação com valores brutos: não considera descontos de INSS e IRRF, médias de horas extras, comissões,
          adicionais, faltas, férias em dobro nem cláusulas de convenção coletiva. A multa do FGTS é depositada
          na conta vinculada. Confira os valores com o RH ou com um advogado trabalhista.
        </p>
      </div>
    </Card>
  )
}
