import { cn } from "@/lib/utils"
import { ROTA_INVESTIMENTOS, ROTA_RESCISAO, TITULOS, type Rota } from "@/lib/rotas"

interface HeaderProps {
  rota: Rota
}

const LINKS: { rota: Rota; label: string }[] = [
  { rota: ROTA_INVESTIMENTOS, label: "Investimentos" },
  { rota: ROTA_RESCISAO, label: "Rescisão CLT" },
]

export function Header({ rota }: HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 min-h-20 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img 
            src="https://onp.nyc3.cdn.digitaloceanspaces.com/logo-preta" 
            alt="ONP" 
            className="h-8 md:h-10 w-auto"
          />
          <div className="h-8 w-px bg-gray-300" />
          <h1 className="text-base md:text-lg font-semibold text-primary-dark">
            {TITULOS[rota]}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <nav className="flex gap-1 rounded-md bg-gray-100 p-1" aria-label="Calculadoras">
            {LINKS.map(link => (
              <a
                key={link.rota}
                href={link.rota}
                aria-current={rota === link.rota ? "page" : undefined}
                className={cn(
                  "rounded px-3 py-1.5 text-sm font-medium transition-colors",
                  rota === link.rota ? "bg-white text-black shadow-sm" : "text-gray-600 hover:text-black"
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <a 
            href="https://onovoprogramador.com" 
            target="_blank" 
            rel="noopener noreferrer"
            className="bg-black text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-gray-800 transition-colors hidden lg:block"
          >
            Conheça nossa escola de programação
          </a>
        </div>
      </div>
    </header>
  )
}
