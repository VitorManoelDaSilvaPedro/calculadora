import { useState } from "react"
import { RescisaoForm } from "@/components/Rescisao/RescisaoForm"
import { RescisaoResultado } from "@/components/Rescisao/RescisaoResultado"
import type { RescisaoInput, RescisaoResult } from "@/types/rescisao.types"

export function RescisaoPage() {
  const [calculo, setCalculo] = useState<{ result: RescisaoResult; input: RescisaoInput } | null>(null)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
        <RescisaoForm onCalculate={(result, input) => setCalculo({ result, input })} />
        {calculo && <RescisaoResultado result={calculo.result} input={calculo.input} />}
      </div>
    </div>
  )
}
