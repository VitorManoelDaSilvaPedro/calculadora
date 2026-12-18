export const ROTA_INVESTIMENTOS = "/"
export const ROTA_RESCISAO = "/rescisao"

export type Rota = typeof ROTA_INVESTIMENTOS | typeof ROTA_RESCISAO

export const TITULOS: Record<Rota, string> = {
  [ROTA_INVESTIMENTOS]: "Calculadora de investimentos para desenvolvedores",
  [ROTA_RESCISAO]: "Calculadora de rescisão CLT",
}

export function rotaAtual(pathname: string = window.location.pathname): Rota {
  return pathname.replace(/\/+$/, "") === ROTA_RESCISAO ? ROTA_RESCISAO : ROTA_INVESTIMENTOS
}
