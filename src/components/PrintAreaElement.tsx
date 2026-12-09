/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Lancamento, Fechamento, PrintCalculadoraData } from "../types";

interface PrintAreaElementProps {
  printType: "fechamento" | "item" | "consolidado" | "recebimento" | "lista_pendentes" | "devedor_individual" | "calculadora" | null;
  activeItem: Lancamento | null;
  activeFechamento: Fechamento | null;
  activeConsolidado: {
    loja: string;
    dataInicio: string;
    dataFim: string;
    itensDia: number;
    itensNoite: number;
    servDia: number;
    servNoite: number;
    entradas: number;
    delivery: number;
    taxaEntrega: number;
    couvert: number;
    descDelivery: number;
    totalFinal: number;
  } | null;
  activeRecebimento?: {
    cliente: string;
    valorPago: number;
    saldoDevedorAnterior: number;
    saldoDevedorAtual: number;
    loja: string;
    dataHora: string;
  } | null;
  activeListaPendentes?: {
    loja: string;
    devedores: { cliente: string; saldoDevedor: number }[];
    totalPendentes: number;
    dataHora: string;
  } | null;
  activeDevedorIndividual?: {
    loja: string;
    cliente: string;
    totalOriginal: number;
    totalPago: number;
    saldoDevedor: number;
    registros: {
      id: number;
      data: string;
      hora?: string;
      turno: string;
      valorOriginal: number;
      valorPago: number;
      valorRestante: number;
    }[];
    dataHora: string;
  } | null;
  activeCalculadora?: PrintCalculadoraData | null;
}

export default function PrintAreaElement({
  printType,
  activeItem,
  activeFechamento,
  activeConsolidado,
  activeRecebimento,
  activeListaPendentes,
  activeDevedorIndividual,
  activeCalculadora,
}: PrintAreaElementProps) {
  if (!printType) return <div id="printArea"></div>;

  return (
    <div id="printArea" className="receipt-mode text-black text-sm p-4 w-[300px] bg-white mx-auto">
      {/* 1. SINGLE ITEM VOUCHER PRINT */}
      {printType === "item" && activeItem && (
        <div className="space-y-3 font-mono">
          <div className="text-center font-black text-lg border-b border-dashed border-black pb-2 mb-2 uppercase">
            {activeItem.loja}
          </div>
          <div className="text-center font-bold tracking-wider mb-2 uppercase">
            {activeItem.tipo === "pendente" ? "COMPROVANTE DE PENDENTE" : "COMPROVANTE DE LANÇAMENTO"}
          </div>
          <div className="space-y-1 text-xs">
            {activeItem.tipo === "pendente" ? (
              <>
                <p><b>DEVEDOR:</b> {activeItem.descricao.toUpperCase()}</p>
                <div className="flex justify-between py-0.5 border-b border-dotted border-black/30">
                  <span><b>DATA:</b> {activeItem.data.split("-").reverse().join("/")}</span>
                  <span className="uppercase"><b>TURNO:</b> {activeItem.turno}</span>
                </div>
                {activeItem.hora && <p><b>HORA:</b> {activeItem.hora}</p>}
                {activeItem.observacao && <p className="whitespace-pre-wrap"><b>OBS:</b> {activeItem.observacao}</p>}
              </>
            ) : (
              <>
                <p><b>DATA:</b> {activeItem.data.split("-").reverse().join("/")}</p>
                <p><b>TURNO:</b> {activeItem.turno?.toUpperCase()}</p>
                <p>
                  <b>CATEGORIA:</b>{" "}
                  {activeItem.tipo === "entrada"
                    ? "CONSUMO / ENTRADA"
                    : activeItem.tipo === "saida"
                    ? "DINHEIRO E SAÍDA"
                    : activeItem.tipo === "ajuste"
                    ? "AJUSTE"
                    : String(activeItem.tipo).toUpperCase()}
                </p>
                <p className="whitespace-pre-wrap"><b>DESC:</b> {activeItem.descricao}</p>
                {activeItem.observacao && <p className="whitespace-pre-wrap"><b>OBS:</b> {activeItem.observacao}</p>}
              </>
            )}
          </div>
          <hr className="border-t border-dashed border-black my-2" />
          {activeItem.descontoPercentual && activeItem.descontoPercentual > 0 && activeItem.valorOriginal !== undefined && (
            <div className="space-y-0.5 text-xs mb-1">
              <div className="flex justify-between">
                <span>VALOR NORMAL:</span>
                <span>R$ {activeItem.valorOriginal.toFixed(2)}</span>
              </div>
              {activeItem.valorValePago !== undefined ? (
                <>
                  <div className="flex justify-between">
                    <span>DESCONTO ({activeItem.descontoPercentual}%):</span>
                    <span>R$ {activeItem.valor.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VALE PAGO (AJUSTES):</span>
                    <span>R$ {activeItem.valorValePago.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span>DESCONTO ({activeItem.descontoPercentual}%):</span>
                  <span>- R$ {(activeItem.valorOriginal - activeItem.valor).toFixed(2)}</span>
                </div>
              )}
            </div>
          )}
          <div className="text-right text-base font-black">
            {activeItem.valorValePago !== undefined
              ? "VALOR ENTRADA:"
              : activeItem.descontoPercentual && activeItem.descontoPercentual > 0
              ? "VALOR FINAL:"
              : "VALOR:"}{" "}
            R$ {activeItem.valor.toFixed(2)}
          </div>
          <div className="text-center text-[10px] mt-6 border-t border-black pt-2">
            Assinatura: ___________________________
          </div>
        </div>
      )}

      {/* 2. SHIFT CLOSING REPORT PRINT */}
      {printType === "fechamento" && activeFechamento && (
        <div className="space-y-3">
          <div className="text-center font-extrabold text-xl border-b-2 border-black pb-2 mb-2 uppercase">
            {activeFechamento.loja}
          </div>
          <div className="text-center font-black tracking-wide border-b border-black pb-2">
            RELATÓRIO DE FECHAMENTO
          </div>
          <div className="space-y-1 font-mono text-xs text-center border-b border-dashed border-black pb-2">
            <p><b>DATA:</b> {activeFechamento.data}</p>
            <p><b>TURNO:</b> {activeFechamento.turno}</p>
            <p><b>OPERADOR:</b> {activeFechamento.operador}</p>
            <p><b>FECHADO EM:</b> {activeFechamento.dataHora}</p>
          </div>

          <div className="space-y-1 font-mono text-xs pt-2">
            <div className="flex justify-between">
              <span>SALDO INICIAL (ABERTURA):</span>
              <span className="font-bold">R$ {(activeFechamento.saldoInicial ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>VENDA ITENS (LANÇADOS):</span>
              <span className="font-bold">R$ {(activeFechamento.vendas || []).reduce((vSum, v) => vSum + (v?.itens ?? 0), 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>TAXAS DE SERVIÇO:</span>
              <span className="font-bold">R$ {(activeFechamento.vendas || []).reduce((vSum, v) => vSum + (v?.servico ?? 0), 0).toFixed(2)}</span>
            </div>
            {(activeFechamento.vendas || []).reduce((vSum, v) => vSum + (v?.taxaEntrega ?? 0), 0) > 0 && (
              <div className="flex justify-between">
                <span>TAXAS DE ENTREGA:</span>
                <span className="font-bold">R$ {(activeFechamento.vendas || []).reduce((vSum, v) => vSum + (v?.taxaEntrega ?? 0), 0).toFixed(2)}</span>
              </div>
            )}
            <hr className="border-t border-dashed border-black my-2" />
            
            <div className="flex justify-between font-bold">
              <span>(+) ENTRADAS (CONSUMO):</span>
              <span>R$ {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'entrada').reduce((sum, l) => sum + (l?.valor ?? 0), 0).toFixed(2)}</span>
            </div>
            {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'entrada').length > 0 && (
              <div className="pl-3 pr-1 py-0.5 text-[11px] text-slate-750 font-mono border-l border-dashed border-slate-350 space-y-0.5 my-1">
                {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'entrada').map((l) => (
                  <div key={l?.id} className="flex justify-between">
                    <span className="truncate max-w-[160px]">- {l?.descricao || 'Sem descrição'}{l?.descontoPercentual ? ` (-${l.descontoPercentual}%)` : ''}{l?.observacao ? ` (${l.observacao})` : ''}</span>
                    <span>R$ {(l?.valor ?? 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between font-bold">
              <span>(-) DINHEIRO E SAÍDAS:</span>
              <span>R$ {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'saida').reduce((sum, l) => sum + (l?.valor ?? 0), 0).toFixed(2)}</span>
            </div>
            {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'saida').length > 0 && (
              <div className="pl-3 pr-1 py-0.5 text-[11px] text-slate-750 font-mono border-l border-dashed border-slate-350 space-y-0.5 my-1">
                {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'saida').map((l) => (
                  <div key={l?.id} className="flex justify-between">
                    <span className="truncate max-w-[160px]">- {l?.descricao || 'Sem descrição'}{l?.descontoPercentual ? ` (-${l.descontoPercentual}%)` : ''}{l?.observacao ? ` (${l.observacao})` : ''}</span>
                    <span>R$ {(l?.valor ?? 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between font-bold">
              <span>⚖️ AJUSTES:</span>
              <span>R$ {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'ajuste').reduce((sum, l) => sum + (l?.valor ?? 0), 0).toFixed(2)}</span>
            </div>
            {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'ajuste').length > 0 && (
              <div className="pl-3 pr-1 py-0.5 text-[11px] text-slate-750 font-mono border-l border-dashed border-slate-350 space-y-0.5 my-1">
                {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'ajuste').map((l) => (
                  <div key={l?.id} className="flex justify-between">
                    <span className="truncate max-w-[160px]">- {l?.descricao || 'Sem descrição'}{l?.descontoPercentual ? ` (-${l.descontoPercentual}%)` : ''}{l?.observacao ? ` (${l.observacao})` : ''}</span>
                    <span>R$ {(l?.valor ?? 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between font-bold">
              <span>⏳ PENDENTES:</span>
              <span>R$ {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'pendente').reduce((sum, l) => sum + (l?.valor ?? 0), 0).toFixed(2)}</span>
            </div>
            {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'pendente').length > 0 && (
              <div className="pl-3 pr-1 py-0.5 text-[11px] text-slate-750 font-mono border-l border-dashed border-slate-350 space-y-0.5 my-1">
                {(activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'pendente').map((l) => (
                  <div key={l?.id} className="flex justify-between">
                    <span className="truncate max-w-[160px]">- {l?.descricao || 'Sem descrição'}{l?.observacao ? ` (${l.observacao})` : ''}</span>
                    <span>R$ {(l?.valor ?? 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
            
            <hr className="border-t border-dashed border-black my-2" />
            <div className="flex justify-between">
              <span>GAVETA FINAL (DIGITADO):</span>
              <span className="font-bold">R$ {(activeFechamento.saldoFinal ?? 0).toFixed(2)}</span>
            </div>
            
            {(() => {
              const vEnt = (activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'entrada').reduce((a,b) => a + (b?.valor ?? 0), 0);
              const vSai = (activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'saida').reduce((a,b) => a + (b?.valor ?? 0), 0);
              const vAju = (activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'ajuste').reduce((a,b) => a + (b?.valor ?? 0), 0);
              const vPen = (activeFechamento.lancamentos || []).filter(l => l && l.tipo === 'pendente').reduce((a,b) => a + (b?.valor ?? 0), 0);
              const voltLiq = (vEnt + vSai + vAju + vPen + (activeFechamento.saldoFinal ?? 0)) - (activeFechamento.saldoInicial ?? 0);
              const fItens = (activeFechamento.vendas || []).reduce((vSum, v) => vSum + (v?.itens ?? 0), 0);
              const diferenca = voltLiq - fItens;
              
              return (
                <>
                  <div className="flex justify-between font-black">
                    <span>VOLUME LÍQUIDO:</span>
                    <span>R$ {voltLiq.toFixed(2)}</span>
                  </div>
                  <hr className="border-t-2 border-black my-2" />
                  <div className="flex justify-between text-lg font-black pt-1">
                    <span>DIFERENÇA:</span>
                    <span>R$ {diferenca.toFixed(2)}</span>
                  </div>
                </>
              );
            })()}
          </div>
          <br /><br />
          <div className="text-center text-[10px] border-t border-black pt-3">
            _________________________________<br />
            Assinatura Responsável
          </div>
        </div>
      )}

      {/* 3. CONSOLIDATED PERIOD REPORT PRINT */}
      {printType === "consolidado" && activeConsolidado && (
        <div className="space-y-3">
          <div className="text-center font-extrabold text-xl border-b-2 border-black pb-2 mb-2 uppercase">
            {activeConsolidado.loja}
          </div>
          <div className="text-center font-black tracking-wide border-b border-black pb-2 uppercase">
            FECHAMENTO CONSOLIDADO
          </div>
          <div className="space-y-1 font-mono text-xs text-center border-b border-dashed border-black pb-2">
            <p><b>INÍCIO:</b> {activeConsolidado.dataInicio}</p>
            <p><b>FIM:</b> {activeConsolidado.dataFim}</p>
            <p><b>IMPRESSO EM:</b> {new Date().toLocaleString()}</p>
          </div>

          <div className="space-y-2 font-mono text-xs pt-2">
            <div>
              <p className="font-bold text-center border-b border-slate-300 pb-1 mb-1">FATURAMENTO (+)</p>
              <div className="flex justify-between">
                <span>Itens Dia:</span>
                <span>R$ {activeConsolidado.itensDia.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Itens Noite:</span>
                <span>R$ {activeConsolidado.itensNoite.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Bruto:</span>
                <span>R$ {activeConsolidado.delivery.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t border-slate-200">
                <span>Subtotal Faturado:</span>
                <span>R$ {(activeConsolidado.itensDia + activeConsolidado.itensNoite + activeConsolidado.delivery).toFixed(2)}</span>
              </div>
            </div>

            <div className="pt-2">
              <p className="font-bold text-center border-b border-slate-300 pb-1 mb-1">DEDUÇÕES (-)</p>
              <div className="flex justify-between">
                <span>Serviço Dia:</span>
                <span>R$ {activeConsolidado.servDia.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Serviço Noite:</span>
                <span>R$ {activeConsolidado.servNoite.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Consumos Internos:</span>
                <span>R$ {activeConsolidado.entradas.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Desconto/Comissão Deliv:</span>
                <span>R$ {activeConsolidado.descDelivery.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxa de Entrega:</span>
                <span>R$ {activeConsolidado.taxaEntrega.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Couvert:</span>
                <span>R$ {activeConsolidado.couvert.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t border-slate-200">
                <span>Subtotal Deduções:</span>
                <span>
                  R$ {(
                    activeConsolidado.servDia +
                    activeConsolidado.servNoite +
                    activeConsolidado.entradas +
                    activeConsolidado.descDelivery +
                    activeConsolidado.taxaEntrega +
                    activeConsolidado.couvert
                  ).toFixed(2)}
                </span>
              </div>
            </div>

            <hr className="border-t-2 border-black my-2" />
            <div className="flex justify-between text-base font-black pt-1">
              <span>TOTAL LÍQUIDO:</span>
              <span>R$ {activeConsolidado.totalFinal.toFixed(2)}</span>
            </div>
          </div>
          <br /><br />
          <div className="text-center text-[10px] border-t border-black pt-3">
            _________________________________<br />
            Assinatura Responsável
          </div>
        </div>
      )}

      {/* 4. PAYMENT RECEIPT VOUCHER */}
      {printType === "recebimento" && activeRecebimento && (
        <div className="space-y-4">
          <div className="text-center font-black text-lg border-b border-dashed border-black pb-2 mb-2 uppercase">
            {activeRecebimento.loja}
          </div>
          <div className="text-center font-bold tracking-wider mb-2">
            RECIBO DE PAGAMENTO (PENDENTE)
          </div>
          <p className="font-mono text-[10px] text-center text-slate-500">
            COMPROVANTE DO CLIENTE
          </p>
          
          <div className="space-y-1.5 font-mono text-xs pt-1">
            <p><b>CLIENTE:</b> {activeRecebimento.cliente.toUpperCase()}</p>
            <p><b>DATA/HORA:</b> {activeRecebimento.dataHora}</p>
            <p><b>LOJA:</b> {activeRecebimento.loja.toUpperCase()}</p>
          </div>

          <hr className="border-t border-dashed border-black my-2" />
          
          <div className="space-y-1 font-mono text-xs">
            <div className="flex justify-between">
              <span>SALDO DEVEDOR ANTERIOR:</span>
              <span>R$ {activeRecebimento.saldoDevedorAnterior.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-emerald-800 font-bold">
              <span>VALOR PAGO AGORA (-):</span>
              <span>R$ {activeRecebimento.valorPago.toFixed(2)}</span>
            </div>
            <hr className="border-t border-dotted border-black my-1.5" />
            <div className="flex justify-between font-black text-sm text-slate-900">
              <span>SALDO DEVEDOR RESTANTE:</span>
              <span>R$ {activeRecebimento.saldoDevedorAtual.toFixed(2)}</span>
            </div>
          </div>

          <hr className="border-t border-dashed border-black my-3" />
          
          <div className="text-center text-[10px] mt-8 border-t border-slate-300 pt-2 font-mono">
            Assinatura Operador: _____________________
          </div>
          <div className="text-center text-[9px] text-slate-400 font-mono mt-1">
            Obrigado e volte sempre!
          </div>
        </div>
      )}

      {/* 5. LIST OF DEBTORS */}
      {printType === "lista_pendentes" && activeListaPendentes && (
        <div className="space-y-4">
          <div className="text-center font-black text-lg border-b border-dashed border-black pb-2 mb-2 uppercase">
            {activeListaPendentes.loja}
          </div>
          <div className="text-center font-bold tracking-wider mb-2">
            RELAÇÃO DE DEVEDORES
          </div>
          <p className="font-mono text-[9px] text-center text-slate-500 uppercase">
            EMISSÃO: {activeListaPendentes.dataHora}
          </p>
          
          <hr className="border-t border-dashed border-black my-2" />
          
          <div className="space-y-1 font-mono text-xs">
            {activeListaPendentes.devedores.map((dev, i) => (
              <div key={i} className="flex justify-between border-b border-dotted border-black/30 pb-1">
                <span className="truncate max-w-[180px]">{dev.cliente.toUpperCase()}</span>
                <span className="font-bold">R$ {dev.saldoDevedor.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <hr className="border-t-2 border-black my-2" />
          <div className="flex justify-between font-black text-xs text-slate-900 font-mono">
            <span>TOTAL DE PENDENTES:</span>
            <span>R$ {activeListaPendentes.totalPendentes.toFixed(2)}</span>
          </div>

          <div className="text-center text-[10px] mt-8 border-t border-slate-300 pt-2 font-mono">
            Relatório emitido via terminal de caixa.
          </div>
        </div>
      )}

      {/* 6. INDIVIDUAL DEBTOR STATEMENT / DEMONSTRATIVO DO DEVEDOR */}
      {printType === "devedor_individual" && activeDevedorIndividual && (
        <div className="space-y-3 font-mono text-black">
          <div className="text-center font-black text-base border-b border-dashed border-black pb-1 mb-1 uppercase">
            {activeDevedorIndividual.loja}
          </div>
          <div className="text-center font-black tracking-wider text-xs uppercase">
            COMPROVANTE DE PENDENTE
          </div>
          <div className="text-center text-xs font-black uppercase pb-1 border-b border-dashed border-black">
            DEVEDOR: {activeDevedorIndividual.cliente}
          </div>

          {/* Cabeçalho das colunas com apenas DATA, TURNO e VALOR */}
          <div className="flex justify-between text-[11px] font-black border-b border-black pt-1 pb-1 uppercase">
            <span className="w-24">DATA</span>
            <span className="w-16 text-center">TURNO</span>
            <span className="flex-1 text-right">VALOR</span>
          </div>

          {/* Lista com cada lançamento na linha: DATA, TURNO e VALOR */}
          <div className="space-y-1 text-xs pt-0.5">
            {activeDevedorIndividual.registros.map((reg, idx) => (
              <div key={idx} className="flex justify-between items-center py-0.5 border-b border-dotted border-black/30">
                <span className="w-24 font-bold">
                  {reg.data.split("-").reverse().join("/")}
                </span>
                <span className="w-16 text-center font-bold text-black uppercase">
                  {reg.turno || "DIA"}
                </span>
                <span className="flex-1 text-right font-black">
                  R$ {reg.valorRestante.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <hr className="border-t-2 border-black my-2" />

          {/* Total do devedor */}
          <div className="flex justify-between text-sm font-black pt-0.5">
            <span>TOTAL A PAGAR:</span>
            <span>R$ {activeDevedorIndividual.saldoDevedor.toFixed(2)}</span>
          </div>

          <hr className="border-t border-dashed border-black my-2" />

          <div className="text-center text-[10px] mt-6 border-t border-black pt-1">
            Assinatura: _____________________
          </div>
        </div>
      )}

      {/* 7. CALCULATOR TAPE RECEIPT PRINT */}
      {printType === "calculadora" && activeCalculadora && (
        <div className="space-y-2 font-mono">
          <div className="text-center font-extrabold text-lg border-b-2 border-black pb-1 uppercase">
            {activeCalculadora.loja}
          </div>
          <div className="space-y-0.5 text-[11px] text-center border-b border-dashed border-black pb-2">
            <p><b>OPERADOR:</b> {activeCalculadora.operador}</p>
            <p><b>DATA/HORA:</b> {activeCalculadora.dataHora}</p>
          </div>

          <div className="space-y-1 text-xs pt-1">
            {activeCalculadora.linhas.map((l, i) => {
              if (l.type === "divider") {
                return (
                  <div key={i} className="text-center text-[10px] border-t border-b border-dashed border-black py-0.5 my-1">
                    --- NOVA CONTA ---
                  </div>
                );
              }
              if (l.type === "total") {
                return (
                  <div key={i} className="pt-0.5 pb-1">
                    <div className="border-t border-dashed border-gray-400 mb-1" />
                    <div className="flex justify-between font-black text-sm">
                      <span>{l.isNeg ? "-" : "+"} TOTAL:</span>
                      <span>{l.hasError ? "Erro (/0)" : `R$ ${l.formattedValue}`}</span>
                    </div>
                    {l.comment && (
                      <div className="text-[12px] font-bold text-right break-words">
                        {l.comment}
                      </div>
                    )}
                  </div>
                );
              }
              if (l.kind === "calc") {
                return (
                  <div key={i} className="flex items-baseline justify-between gap-2">
                    <span className="font-bold whitespace-nowrap">
                      {l.op} {l.formattedValue}
                    </span>
                    {l.comment && (
                      <span className="text-right text-[13px] font-bold break-words flex-1">
                        {l.comment}
                      </span>
                    )}
                  </div>
                );
              }
              if (l.kind === "empty") {
                return (
                  <div key={i} className="h-4 leading-4">
                    &nbsp;
                  </div>
                );
              }
              if (l.raw && l.raw.trim() !== "") {
                return (
                  <div key={i} className="text-sm font-bold break-words">
                    {l.raw}
                  </div>
                );
              }
              return null;
            })}
          </div>

          <hr className="border-t-2 border-black my-2" />
          <div className="flex justify-between text-base font-black">
            <span>SALDO FINAL:</span>
            <span>
              {activeCalculadora.saldoFinal < 0 ? "-" : ""}R${" "}
              {Math.abs(activeCalculadora.saldoFinal).toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </span>
          </div>
          <hr className="border-t border-dashed border-black my-2" />
          <div className="text-center text-[10px] pt-1">
            Terminal de Caixa
          </div>
        </div>
      )}
    </div>
  );
}
