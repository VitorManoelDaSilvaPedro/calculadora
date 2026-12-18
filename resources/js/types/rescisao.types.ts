export type MotivoRescisao =
  | 'sem_justa_causa'
  | 'pedido_demissao'
  | 'justa_causa'
  | 'acordo'

export type AvisoPrevio = 'trabalhado' | 'indenizado' | 'nao_cumprido'

export type RescisaoInput = {
  salario: number
  /** Data de admissão no formato YYYY-MM-DD */
  dataAdmissao: string
  /** Último dia de trabalho (data do desligamento) no formato YYYY-MM-DD */
  dataDesligamento: string
  motivo: MotivoRescisao
  avisoPrevio: AvisoPrevio
  /** Quantidade de períodos aquisitivos completos de férias ainda não gozados */
  feriasVencidas: number
  /** Saldo do FGTS antes da rescisão. Quando ausente, é estimado. */
  saldoFgts?: number
}

export type VerbaRescisoria = {
  id: string
  descricao: string
  detalhe: string
  valor: number
  tipo: 'provento' | 'desconto'
}

export type RescisaoResult = {
  verbas: VerbaRescisoria[]
  totalProventos: number
  totalDescontos: number
  totalLiquido: number
  diasAvisoPrevio: number
  diasAvisoIndenizado: number
  dataProjetada: string
  anosCompletos: number
  fgts: {
    saldoInformado: number
    saldoEstimado: boolean
    depositoRescisao: number
    percentualMulta: number
    multa: number
    percentualSaque: number
    valorSaque: number
  }
  seguroDesemprego: boolean
  totalAReceber: number
}

export type RescisaoErrors = Partial<Record<'salario' | 'dataAdmissao' | 'dataDesligamento' | 'feriasVencidas' | 'saldoFgts', string>>
