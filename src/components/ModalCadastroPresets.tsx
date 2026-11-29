/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from "react";
import { X, Plus, Trash2, Pencil, Percent, CheckSquare, Square, SlidersHorizontal, Check } from "lucide-react";
import { PresetDestino, PresetLancamento } from "../types";

interface ModalCadastroPresetsProps {
  isOpen: boolean;
  onClose: () => void;
  presets: PresetLancamento[];
  onSavePreset: (preset: PresetLancamento, isEdit: boolean) => void;
  onDeletePreset: (id: string) => void;
}

const DESTINO_OPTIONS: { key: PresetDestino; label: string; colorClass: string; badgeClass: string }[] = [
  {
    key: "entrada",
    label: "+ Consumo / Entradas",
    colorClass: "border-blue-500 bg-blue-50 text-blue-800",
    badgeClass: "bg-blue-100 text-blue-700 border-blue-200"
  },
  {
    key: "ajuste",
    label: "Ajustes",
    colorClass: "border-indigo-500 bg-indigo-50 text-indigo-800",
    badgeClass: "bg-indigo-100 text-indigo-700 border-indigo-200"
  },
  {
    key: "saida",
    label: "- Dinheiro e Saídas",
    colorClass: "border-rose-500 bg-rose-50 text-rose-800",
    badgeClass: "bg-rose-100 text-rose-700 border-rose-200"
  }
];

export default function ModalCadastroPresets({
  isOpen,
  onClose,
  presets,
  onSavePreset,
  onDeletePreset
}: ModalCadastroPresetsProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [descontoStr, setDescontoStr] = useState("0");
  const [destinos, setDestinos] = useState<PresetDestino[]>(["entrada"]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setNome("");
    setDescontoStr("0");
    setDestinos(["entrada"]);
  };

  const toggleDestino = (dest: PresetDestino) => {
    setDestinos((prev) =>
      prev.includes(dest) ? prev.filter((d) => d !== dest) : [...prev, dest]
    );
  };

  const handleEditClick = (p: PresetLancamento) => {
    setEditingId(p.id);
    setNome(p.nome);
    setDescontoStr(String(p.descontoPercentual ?? 0).replace(".", ","));
    setDestinos(p.destinos && p.destinos.length > 0 ? p.destinos : ["entrada"]);
  };

  const parsedDesconto = Math.max(
    0,
    Math.min(100, parseFloat(descontoStr.replace(",", ".")) || 0)
  );
  const exemploDescontado = Math.round((100 * (1 - parsedDesconto / 100)) * 100) / 100;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanNome = nome.trim().toUpperCase();
    if (!cleanNome) {
      alert("Digite o nome da opção pré-cadastrada (ex: FUNCIONÁRIOS).");
      return;
    }
    if (destinos.length === 0) {
      alert("Marque pelo menos um local onde esta opção deve aparecer (Consumo/Entradas, Ajustes ou Dinheiro/Saídas).");
      return;
    }

    const preset: PresetLancamento = {
      id: editingId || `preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      nome: cleanNome,
      descontoPercentual: parsedDesconto,
      destinos
    };

    onSavePreset(preset, !!editingId);
    resetForm();
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[80] p-4 transition-all duration-300 animate-fade-in">
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose}></div>

      <div className="relative bg-white w-full max-w-2xl rounded-3xl shadow-3xl overflow-hidden border border-slate-200 z-10 flex flex-col max-h-[92vh] animate-scale-up">
        {/* Header */}
        <div className="bg-slate-900 border-b border-slate-800 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500/20 text-amber-400 p-2.5 rounded-xl border border-amber-500/30">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Configurações Operacionais
              </span>
              <h2 className="text-base md:text-lg font-sans font-black tracking-tight text-white uppercase italic">
                Cadastrar Consumos, Saídas ou Ajustes
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="text-slate-400 hover:text-white bg-slate-800 p-2 rounded-xl transition-all cursor-pointer"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          {/* Form Card */}
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-sans text-xs font-black uppercase tracking-wider text-slate-700">
                {editingId ? "✏️ Editar Opção Pré-Cadastrada" : "➕ Nova Opção Pré-Cadastrada"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[10px] font-mono font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Cancelar Edição
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                  NOME DA OPÇÃO (EX: FUNCIONÁRIOS)
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-500 p-3 rounded-xl outline-none font-bold text-xs text-slate-800 uppercase"
                  placeholder="Ex: FUNCIONÁRIOS, CONSUMO COZINHA, QUEBRA..."
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                  DESCONTO (%)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-500 p-3 pr-9 rounded-xl outline-none font-mono font-black text-xs text-slate-800"
                    placeholder="0"
                    value={descontoStr}
                    onChange={(e) => setDescontoStr(e.target.value)}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Percent className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>
              </div>
            </div>

            {/* Live Discount Simulation */}
            <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-slate-300">
                Simulação (Valor digitado <strong className="text-white">R$ 100,00</strong>):
              </span>
              <span className="font-bold text-emerald-400">
                {parsedDesconto > 0
                  ? `Normal: R$ 100,00  |  Desc. ${parsedDesconto}%  →  Final: R$ ${exemploDescontado.toFixed(2).replace(".", ",")}`
                  : "Sem desconto (0%)  →  Final: R$ 100,00"}
              </span>
            </div>

            {/* Destination Checkboxes */}
            <div className="space-y-2">
              <label className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                ONDE ESTA OPÇÃO PODE APARECER (MARQUE UM OU MAIS):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DESTINO_OPTIONS.map((opt) => {
                  const checked = destinos.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleDestino(opt.key)}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 text-left text-xs font-bold transition-all cursor-pointer ${
                        checked
                          ? opt.colorClass
                          : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0" />
                      )}
                      <span className="leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-mono font-black uppercase text-xs tracking-wider shadow-md active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {editingId ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" /> Salvar Alterações
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-amber-400" /> Cadastrar Opção
                </>
              )}
            </button>
          </form>

          {/* List of Registered Presets */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider">
                OPÇÕES PRÉ-CADASTRADAS ({presets.length})
              </span>
            </div>

            {presets.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-400 italic">
                Nenhuma opção pré-cadastrada ainda. Adicione acima (ex: FUNCIONÁRIOS com 50% de desconto).
              </div>
            ) : (
              <div className="space-y-2">
                {presets.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-sans font-black text-sm text-slate-800 uppercase">
                          {p.nome}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-black px-2 py-0.5 rounded-full border ${
                            p.descontoPercentual > 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          {p.descontoPercentual > 0
                            ? `${p.descontoPercentual}% DE DESCONTO`
                            : "SEM DESCONTO"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(p.destinos || []).map((d) => {
                          const meta = DESTINO_OPTIONS.find((opt) => opt.key === d);
                          if (!meta) return null;
                          return (
                            <span
                              key={d}
                              className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditClick(p)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                        title="Editar pré-cadastro"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Deseja excluir a opção pré-cadastrada "${p.nome}"?`)) {
                            onDeletePreset(p.id);
                            if (editingId === p.id) resetForm();
                          }
                        }}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                        title="Excluir pré-cadastro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-100 border-t border-slate-200 px-6 py-3.5 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-mono font-bold uppercase text-xs tracking-wider transition-all cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
