/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from "react";
import { X, ShoppingCart, Check } from "lucide-react";
import { Venda } from "../types";

interface ModalVendaProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (servico: number, itensTotal: number, taxaEntrega: number, itensBase: number, editId: number | null) => void;
  vendaToEdit?: Venda | null;
}

export default function ModalVenda({ isOpen, onClose, onSave, vendaToEdit }: ModalVendaProps) {
  const [servico, setServico] = useState("");
  const [taxaEntrega, setTaxaEntrega] = useState("");
  const [itens, setItens] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (vendaToEdit) {
        setServico(vendaToEdit.servico > 0 ? vendaToEdit.servico.toString().replace(".", ",") : "");
        setTaxaEntrega(
          (vendaToEdit.taxaEntrega ?? 0) > 0
            ? (vendaToEdit.taxaEntrega ?? 0).toString().replace(".", ",")
            : ""
        );
        const baseVal = vendaToEdit.itensBase ?? vendaToEdit.itens;
        setItens(baseVal > 0 ? baseVal.toString().replace(".", ",") : "");
      } else {
        setServico("");
        setTaxaEntrega("");
        setItens("");
      }
    }
  }, [isOpen, vendaToEdit]);

  if (!isOpen) return null;

  const servicoNum = parseFloat(servico.replace(",", ".")) || 0;
  const taxaEntregaNum = parseFloat(taxaEntrega.replace(",", ".")) || 0;
  const itensBaseNum = parseFloat(itens.replace(",", ".")) || 0;
  const totalSoma = Math.round((servicoNum + taxaEntregaNum + itensBaseNum) * 100) / 100;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(servicoNum, totalSoma, taxaEntregaNum, itensBaseNum, vendaToEdit ? vendaToEdit.id : null);
    setServico("");
    setTaxaEntrega("");
    setItens("");
    onClose();
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[70] p-4 transition-all duration-300 animate-fade-in">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose}></div>
      
      {/* Card Content */}
      <div className="relative bg-white w-full max-w-md rounded-3xl shadow-3xl overflow-hidden border border-slate-200 z-10 flex flex-col animate-scale-up">
        
        {/* Top Header Card */}
        <div className="bg-slate-900 border-b border-slate-800 text-white px-6 py-4.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-purple-500/20 text-purple-400 p-2.5 rounded-xl border border-purple-500/30">
              <ShoppingCart className="w-5 h-5 text-status-sales" />
            </div>
            <div>
              <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Operações de Caixa
              </span>
              <h2 className="text-base md:text-lg font-sans font-black tracking-tight text-white uppercase italic">
                Registrar Nova Venda
              </h2>
            </div>
          </div>
          <button 
            className="text-slate-400 hover:text-white bg-slate-800 p-2 rounded-xl transition-all cursor-pointer" 
            onClick={onClose}
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <div className="space-y-1.5">
            <label className="font-mono text-[10px] font-black text-rose-600 uppercase tracking-wider block">
              TAXA DE SERVIÇO / GORJETA (OPCIONAL)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <span className="text-slate-400 font-mono text-xs font-bold">R$</span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 p-3 font-mono text-sm font-black text-slate-800 outline-none focus:bg-white focus:border-status-sales focus:ring-1 focus:ring-status-sales transition-soft"
                placeholder="0,00"
                value={servico}
                onChange={(e) => setServico(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10px] font-black text-sky-600 uppercase tracking-wider block">
              TAXA DE ENTREGA (OPCIONAL)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <span className="text-slate-400 font-mono text-xs font-bold">R$</span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 p-3 font-mono text-sm font-black text-slate-800 outline-none focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-soft"
                placeholder="0,00"
                value={taxaEntrega}
                onChange={(e) => setTaxaEntrega(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10px] font-black text-purple-600 uppercase tracking-wider block">
              TOTAL DE ITENS VENDIDOS (R$)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <span className="text-slate-400 font-mono text-xs font-bold">R$</span>
              </div>
              <input
                type="text"
                inputMode="decimal"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 p-3 font-mono text-sm font-black text-slate-800 outline-none focus:bg-white focus:border-status-sales focus:ring-1 focus:ring-status-sales transition-soft"
                placeholder="0,00"
                value={itens}
                onChange={(e) => setItens(e.target.value)}
              />
            </div>
          </div>

          {/* Live Combined Sum Preview */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2 border border-slate-800">
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-400 border-b border-slate-800 pb-2">
              <div>
                <span className="block uppercase">Itens</span>
                <span className="text-white font-bold">R$ {itensBaseNum.toFixed(2)}</span>
              </div>
              <div>
                <span className="block uppercase">Serviço</span>
                <span className="text-emerald-400 font-bold">R$ {servicoNum.toFixed(2)}</span>
              </div>
              <div>
                <span className="block uppercase">Tx. Entrega</span>
                <span className="text-sky-400 font-bold">R$ {taxaEntregaNum.toFixed(2)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <span className="font-mono text-[10px] font-black uppercase tracking-wider text-purple-300">
                TOTAL VENDA ITENS (SOMA):
              </span>
              <span className="font-mono text-lg font-black text-white">
                R$ {totalSoma.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Buttons Footer */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              className="bg-slate-100 text-slate-600 hover:bg-slate-200 py-3 rounded-xl font-mono font-bold uppercase text-xs tracking-wider transition-soft cursor-pointer active:scale-95 text-center"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-status-sales hover:bg-[#802cc9] text-white py-3 rounded-xl font-mono font-black uppercase text-xs tracking-wider shadow-md shadow-purple-500/10 hover:shadow-purple-500/20 active:scale-95 transition-soft cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" /> Confirmar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
