import { Header } from "@/components/Header"
import { CalculatorPage } from "@/pages/CalculatorPage"
import { RescisaoPage } from "@/pages/RescisaoPage"
import { ROTA_RESCISAO, rotaAtual } from "@/lib/rotas"

function App() {
  const rota = rotaAtual()

  return (
    <div className="flex flex-col min-h-screen">
      <Header rota={rota} />
      <main className="flex-1">
        {rota === ROTA_RESCISAO ? <RescisaoPage /> : <CalculatorPage />}
      </main>
    </div>
  )
}

export default App
