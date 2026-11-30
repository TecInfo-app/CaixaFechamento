/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ShiftType = 'Dia' | 'Noite';
export type LancamentoType = 'entrada' | 'saida' | 'ajuste' | 'pendente';
export type PresetDestino = 'entrada' | 'saida' | 'ajuste';

export interface PresetLancamento {
  id: string;
  nome: string;
  descontoPercentual: number;
  destinos: PresetDestino[];
}

export interface PagamentoPendente {
  id: string;
  data: string;
  valor: number;
}

export interface Lancamento {
  id: number;
  valor: number;
  valorOriginal?: number;
  descontoPercentual?: number;
  valorValePago?: number;
  isValesPagosAuto?: boolean;
  descricao: string;
  tipo: LancamentoType;
  turno: ShiftType;
  data: string;
  loja: string;
  pagamentos?: PagamentoPendente[];
  observacao?: string;
  hora?: string;
}

export interface Venda {
  id: number;
  servico: number;
  taxaEntrega?: number;
  itensBase?: number;
  itens: number;
  turno: ShiftType;
  data: string;
  loja: string;
}

export interface DadosManuaisDay {
  delivery: number;
  taxaEntrega: number;
  couvert: number;
  descDelivery: number;
}

export interface DadosManuais {
  [idDia: string]: DadosManuaisDay;
}

export interface NotificacaoManual {
  id: number;
  loja: string;
  operador: string;
  dataReferencia: string;
  dataHora: string;
  delivery: number;
  taxaEntrega: number;
  couvert: number;
  descDelivery: number;
  totalLiquido: number;
}

export interface Fechamento {
  id: number;
  loja: string;
  operador: string;
  data: string;
  turno: ShiftType;
  saldoInicial: number;
  saldoFinal: number;
  lancamentos: Lancamento[];
  vendas: Venda[];
  dataHora: string;
}

export interface LocalDB {
  vendas: Venda[];
  lancamentos: Lancamento[];
  dadosManuais: DadosManuais;
  historicoFechamentos: Fechamento[];
  lojas?: string[];
  operadores?: string[];
  presetsLancamentos?: PresetLancamento[];
  ultimaNotificacaoManual?: NotificacaoManual;
}

export interface CaixaTurno {
  lancamentos: Lancamento[];
  vendas: Venda[];
  saldoInicial: number;
  aberto: boolean;
}

export interface PrintCalculadoraLinha {
  type: "entry" | "total" | "divider";
  kind?: "calc" | "text" | "empty";
  op?: string;
  formattedValue?: string;
  comment?: string;
  raw?: string;
  isNeg?: boolean;
  hasError?: boolean;
}

export interface PrintCalculadoraData {
  loja: string;
  operador: string;
  dataHora: string;
  linhas: PrintCalculadoraLinha[];
  saldoFinal: number;
}
