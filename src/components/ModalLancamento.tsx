/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, KeyboardEvent, FormEvent, MouseEvent } from "react";
import { X, Plus, Calculator, Trash2, Printer, Percent } from "lucide-react";
import { Lancamento, LancamentoType, PresetLancamento } from "../types";

interface Adicao {
  id: string;
  valor: number;
}

interface ModalLancamentoProps {
  isOpen: boolean;
  onClose: () => void;
  tipo: LancamentoType | null;
  itemToEdit: Lancamento | null;
  onSave: (
    id: number | null,
    descricao: string,
    valor: number,
    tipo: LancamentoType,
    observacao?: string,
    valorOriginal?: number,
    descontoPercentual?: number,
    valorValePago?: number
  ) => void;
  onPrint?: (
    descricao: string,
    valor: number,
    tipo: LancamentoType,
    observacao?: string,
    valorOriginal?: number,
    descontoPercentual?: number,
    valorValePago?: number
  ) => void;
  existentesClientes?: string[];
  presetsLancamentos?: PresetLancamento[];
}

export default function ModalLancamento({
  isOpen,
  onClose,
  tipo,
  itemToEdit,
  onSave,
  onPrint,
  existentesClientes = [],
  presetsLancamentos = []
}: ModalLancamentoProps) {
  const [descricao, setDescricao] = useState("");
  const [observacao, setObservacao] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [adicoes, setAdicoes] = useState<Adicao[]>([]);
  const [origemCliente, setOrigemCliente] = useState<"salvo" | "novo">("salvo");
  const [origemModo, setOrigemModo] = useState<"preset" | "manual">("manual");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("");
  const [descontoPercentual, setDescontoPercentual] = useState<number>(0);

  const prevInitKeyRef = useRef<string | null>(null);
  const descInputRef = useRef<HTMLInputElement | null>(null);
  const valueInputRef = useRef<HTMLInputElement | null>(null);

  const presetsDisponiveis =
    tipo && tipo !== "pendente"
      ? presetsLancamentos.filter((p) => Array.isArray(p.destinos) && p.destinos.includes(tipo))
      : [];

  // Initialize form states ONLY when opening or switching target item/type (never on background syncs)
  useEffect(() => {
    if (!isOpen || !tipo) {
      prevInitKeyRef.current = null;
      return;
    }

    const initKey = `${tipo}_${itemToEdit ? itemToEdit.id : "new"}`;
    if (prevInitKeyRef.current === initKey) {
      return;
    }
    prevInitKeyRef.current = initKey;

    const matchingPresets =
      tipo !== "pendente"
        ? presetsLancamentos.filter((p) => Array.isArray(p.destinos) && p.destinos.includes(tipo))
        : [];

    if (itemToEdit) {
      setDescricao(itemToEdit.descricao);
      setObservacao(itemToEdit.observacao || "");
      setInputValue("");
      const initialVal = itemToEdit.valorOriginal ?? itemToEdit.valor;
      setAdicoes([{ id: "initial", valor: initialVal }]);
      setOrigemCliente(existentesClientes.includes(itemToEdit.descricao) ? "salvo" : "novo");

      const matched = matchingPresets.find(
        (p) => p.nome.toUpperCase() === itemToEdit.descricao.trim().toUpperCase()
      );
      if (matched && (itemToEdit.descontoPercentual ?? 0) === matched.descontoPercentual) {
        setOrigemModo("preset");
        setSelectedPresetId(matched.id);
        setDescontoPercentual(matched.descontoPercentual);
      } else {
        setOrigemModo("manual");
        setSelectedPresetId("");
        setDescontoPercentual(itemToEdit.descontoPercentual ?? 0);
      }
    } else {
      setDescricao("");
      setObservacao("");
      setInputValue("");
      setAdicoes([]);
      setOrigemCliente(existentesClientes.length > 0 ? "salvo" : "novo");
      setSelectedPresetId("");
      setDescontoPercentual(0);
      setOrigemModo(tipo !== "pendente" && matchingPresets.length > 0 ? "preset" : "manual");
    }
  }, [isOpen, itemToEdit, tipo, existentesClientes, presetsLancamentos]);

  const permitNegative = tipo === "saida" || tipo === "ajuste";

  const somaTemporaria = adicoes.reduce((acc, current) => acc + current.valor, 0);
  const contagemTemporaria = adicoes.length;
  const extraInputVal = parseFloat(inputValue.replace(",", ".")) || 0;
  const validExtraInput = permitNegative ? extraInputVal !== 0 : extraInputVal > 0;
  const valorNormalTotal = Math.round((somaTemporaria + (validExtraInput ? extraInputVal : 0)) * 100) / 100;
  const valorDesconto =
    descontoPercentual > 0
      ? Math.round(valorNormalTotal * (descontoPercentual / 100) * 100) / 100
      : 0;
  const valorFinalCalculado = Math.round((valorNormalTotal - valorDesconto) * 100) / 100;

  const handleAddSoma = (val: number) => {
    if (permitNegative ? val !== 0 : val > 0) {
      setAdicoes((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, valor: val }]);
    }
  };

  const handleKeyDownValue = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = parseFloat(inputValue.replace(",", ".")) || 0;
      if (permitNegative ? val !== 0 : val > 0) {
        handleAddSoma(val);
        setInputValue("");
      }
    }
  };

  const handleAddSomaManual = () => {
    const val = parseFloat(inputValue.replace(",", ".")) || 0;
    if (permitNegative ? val !== 0 : val > 0) {
      handleAddSoma(val);
      setInputValue("");
    }
    valueInputRef.current?.focus();
  };

  const handleRemoveAddition = (id: string) => {
    setAdicoes((prev) => prev.filter((item) => item.id !== id));
  };

  const resolveDefaultDesc = () => {
    if (tipo === "entrada") return "Consumo";
    if (tipo === "saida") return "Dinheiro / Saída";
    if (tipo === "ajuste") return "Ajuste";
    return "Pendente";
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!tipo) return;

    if (permitNegative ? valorNormalTotal === 0 : valorNormalTotal <= 0) {
      alert(
        permitNegative
          ? "Por favor, informe ou some valores diferentes de zero."
          : "Por favor, informe ou some valores maiores que zero."
      );
      return;
    }

    if (tipo !== "pendente" && origemModo === "preset" && !descricao.trim()) {
      alert("Selecione uma opção pré-cadastrada ou mude para Descrever Manualmente.");
      return;
    }

    const isEntradaComDesconto = tipo === "entrada" && descontoPercentual > 0;
    const valorParaSalvar = isEntradaComDesconto ? valorDesconto : valorFinalCalculado;
    const valorValeParaSalvar = isEntradaComDesconto ? valorFinalCalculado : undefined;

    const finalDesc = descricao.trim() || resolveDefaultDesc();
    onSave(
      itemToEdit ? itemToEdit.id : null,
      finalDesc,
      valorParaSalvar,
      tipo,
      observacao.trim() || undefined,
      descontoPercentual > 0 ? valorNormalTotal : undefined,
      descontoPercentual > 0 ? descontoPercentual : undefined,
      valorValeParaSalvar
    );
    onClose();
  };

  const handleSaveAndPrint = (e?: MouseEvent) => {
    if (e) e.preventDefault();
    if (!tipo) return;

    if (permitNegative ? valorNormalTotal === 0 : valorNormalTotal <= 0) {
      alert(
        permitNegative
          ? "Por favor, informe ou some valores diferentes de zero."
          : "Por favor, informe ou some valores maiores que zero."
      );
      return;
    }

    if (tipo !== "pendente" && origemModo === "preset" && !descricao.trim()) {
      alert("Selecione uma opção pré-cadastrada ou mude para Descrever Manualmente.");
      return;
    }

    const isEntradaComDesconto = tipo === "entrada" && descontoPercentual > 0;
    const valorParaSalvar = isEntradaComDesconto ? valorDesconto : valorFinalCalculado;
    const valorValeParaSalvar = isEntradaComDesconto ? valorFinalCalculado : undefined;

    const finalDesc = descricao.trim() || resolveDefaultDesc();

    onSave(
      itemToEdit ? itemToEdit.id : null,
      finalDesc,
      valorParaSalvar,
      tipo,
      observacao.trim() || undefined,
      descontoPercentual > 0 ? valorNormalTotal : undefined,
      descontoPercentual > 0 ? descontoPercentual : undefined,
      valorValeParaSalvar
    );

    if (onPrint) {
      onPrint(
        finalDesc,
        valorParaSalvar,
        tipo,
        observacao.trim() || undefined,
        descontoPercentual > 0 ? valorNormalTotal : undefined,
        descontoPercentual > 0 ? descontoPercentual : undefined,
        valorValeParaSalvar
      );
    } else {
      alert("Impressão não configurada ou disponível neste contexto.");
    }

    onClose();
  };

  const handlePrintOnly = (e?: MouseEvent) => {
    if (e) e.preventDefault();
    if (!tipo) return;

    if (permitNegative ? valorNormalTotal === 0 : valorNormalTotal <= 0) {
      alert(
        permitNegative
          ? "Por favor, informe ou some valores diferentes de zero."
          : "Por favor, informe ou some valores maiores que zero."
      );
      return;
    }

    const isEntradaComDesconto = tipo === "entrada" && descontoPercentual > 0;
    const valorParaImprimir = isEntradaComDesconto ? valorDesconto : valorFinalCalculado;
    const valorValeParaImprimir = isEntradaComDesconto ? valorFinalCalculado : undefined;

    const finalDesc = descricao.trim() || resolveDefaultDesc();

    if (onPrint) {
      onPrint(
        finalDesc,
        valorParaImprimir,
        tipo,
        observacao.trim() || undefined,
        descontoPercentual > 0 ? valorNormalTotal : undefined,
        descontoPercentual > 0 ? descontoPercentual : undefined,
        valorValeParaImprimir
      );
    } else {
      alert("Impressão não configurada ou disponível neste contexto.");
    }
  };

  // Keyboard shortcut listener (Alt + I or F4)
  useEffect(() => {
    const handleKeyDownShortcut = (e: globalThis.KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.altKey && key === "i") || e.key === "F4") {
        e.preventDefault();
        handleSaveAndPrint();
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDownShortcut);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDownShortcut);
    };
  }, [isOpen, tipo, descricao, observacao, inputValue, adicoes, descontoPercentual, origemModo, onPrint]);

  const getThemeProps = () => {
    switch (tipo) {
      case "entrada":
        return {
          bannerColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
          textColor: "text-emerald-600",
          btnColor: "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10",
          borderColor: "hover:border-emerald-500",
          focusRing: "focus:border-emerald-500 focus:ring-emerald-500",
          title: "Novo Consumo / Entrada",
          subtitle: "Registrar faturamento ou consumo de equipe",
          badge: "📈 Entrada",
          descLabel: "DESCRIÇÃO DO CONSUMO / ENTRADA"
        };
      case "saida":
        return {
          bannerColor: "bg-rose-500/10 text-rose-400 border-rose-500/20",
          textColor: "text-rose-600",
          btnColor: "bg-rose-600 hover:bg-rose-700 shadow-rose-600/10",
          borderColor: "hover:border-rose-500",
          focusRing: "focus:border-rose-500 focus:ring-rose-500",
          title: "Dinheiro e Saídas",
          subtitle: "Registrar sangrias ou saídas em dinheiro",
          badge: "📉 Saída",
          descLabel: "DESCRIÇÃO DE DINHEIRO / SAÍDA"
        };
      case "ajuste":
        return {
          bannerColor: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
          textColor: "text-indigo-600",
          btnColor: "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/10",
          borderColor: "hover:border-indigo-500",
          focusRing: "focus:border-indigo-500 focus:ring-indigo-500",
          title: "Novo Ajuste de Caixa",
          subtitle: "Registrar ajustes operacionais separados",
          badge: "⚖️ Ajuste",
          descLabel: "DESCRIÇÃO DO AJUSTE"
        };
      case "pendente":
        return {
          bannerColor: "bg-amber-500/10 text-amber-500 border-amber-500/20",
          textColor: "text-amber-600",
          btnColor: "bg-[#d6961c] hover:bg-[#b07b19] shadow-amber-500/10",
          borderColor: "hover:border-amber-500",
          focusRing: "focus:border-[#d6961c] focus:ring-[#d6961c]",
          title: "Novo Débito Pendente",
          subtitle: "Registrar ficha ou conta pendente de cliente",
          badge: "⚠️ Pendente",
          descLabel: "DESCRIÇÃO DEVE SER O NOME DO CLIENTE"
        };
      default:
        return {
          bannerColor: "bg-slate-500/10 text-slate-400 border-slate-500/20",
          textColor: "text-slate-600",
          btnColor: "bg-slate-600 hover:bg-slate-700 shadow-slate-600/10",
          borderColor: "hover:border-slate-500",
          focusRing: "focus:border-slate-500 focus:ring-slate-500",
          title: "Operações",
          subtitle: "Lançamento no fluxo de caixa",
          badge: "📋 Operação",
          descLabel: "DESCRIÇÃO"
        };
    }
  };

  if (!isOpen || !tipo) return null;

  const theme = getThemeProps();

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[70] p-4 transition-all duration-300 animate-fade-in">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose}></div>
      
      {/* Container Card */}
      <div className="relative bg-white w-full max-w-md rounded-3xl shadow-3xl overflow-hidden border border-slate-200 z-10 flex flex-col max-h-[94vh] animate-scale-up">
        
        {/* Top Header */}
        <div className="bg-slate-900 border-b border-slate-800 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${theme.bannerColor}`}>
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                {itemToEdit ? "Edição Operacional" : "Lançamento de Caixa"}
              </span>
              <h2 className="text-base font-sans font-black tracking-tight text-white uppercase italic">
                {itemToEdit ? `Editar Lançamento` : theme.title}
              </h2>
            </div>
          </div>
          <button 
            className="text-slate-400 hover:text-white bg-slate-800 p-2 rounded-xl transition-all cursor-pointer" 
            type="button" 
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto flex-1">
          
          <div className="space-y-2.5">
            <label className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider block">
              {theme.descLabel}
            </label>
            
            {tipo === "pendente" && existentesClientes && existentesClientes.length > 0 && (
              <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setOrigemCliente("salvo");
                    setDescricao("");
                  }}
                  className={`py-2 px-3 text-center text-[10px] font-black rounded-lg uppercase transition-all font-sans cursor-pointer ${
                    origemCliente === "salvo"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  👤 Cliente Salvo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrigemCliente("novo");
                    setDescricao("");
                    requestAnimationFrame(() => descInputRef.current?.focus());
                  }}
                  className={`py-2 px-3 text-center text-[10px] font-black rounded-lg uppercase transition-all font-sans cursor-pointer ${
                    origemCliente === "novo"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  ➕ Novo Cliente
                </button>
              </div>
            )}

            {/* Toggle between Pre-registered Preset vs Manual Description for entrada / saida / ajuste */}
            {tipo !== "pendente" && (
              <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setOrigemModo("preset");
                    setSelectedPresetId("");
                    setDescontoPercentual(0);
                    setDescricao("");
                  }}
                  className={`py-2 px-2 text-center text-[10px] font-black rounded-lg uppercase transition-all font-sans cursor-pointer ${
                    origemModo === "preset"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  📋 Pré-Cadastrado ({presetsDisponiveis.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrigemModo("manual");
                    setSelectedPresetId("");
                    setDescontoPercentual(0);
                    if (!itemToEdit) setDescricao("");
                    requestAnimationFrame(() => descInputRef.current?.focus());
                  }}
                  className={`py-2 px-2 text-center text-[10px] font-black rounded-lg uppercase transition-all font-sans cursor-pointer ${
                    origemModo === "manual"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  ✏️ Descrever Manual
                </button>
              </div>
            )}

            {tipo === "pendente" && existentesClientes && existentesClientes.length > 0 && origemCliente === "salvo" ? (
              <div className="space-y-1.5 animate-fade-in">
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 font-bold outline-none focus:bg-white focus:border-[#d6961c] cursor-pointer"
                  onChange={(e) => {
                    setDescricao(e.target.value);
                  }}
                  value={descricao}
                  required
                >
                  <option value="">👤 SELECIONAR CLIENTE DA LISTA EXISTENTES...</option>
                  {existentesClientes.map((c, idx) => (
                    <option key={idx} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            ) : tipo !== "pendente" && origemModo === "preset" ? (
              <div className="space-y-1.5 animate-fade-in">
                {presetsDisponiveis.length === 0 ? (
                  <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-3 text-[11px] text-slate-500 text-center">
                    Nenhuma opção pré-cadastrada para esta categoria. Cadastre no menu <strong>Configurações</strong> ou clique em <strong>Descrever Manual</strong>.
                  </div>
                ) : (
                  <select
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 font-bold outline-none focus:bg-white focus:border-slate-500 cursor-pointer"
                    value={selectedPresetId}
                    onChange={(e) => {
                      const pId = e.target.value;
                      setSelectedPresetId(pId);
                      const found = presetsDisponiveis.find((p) => p.id === pId);
                      if (found) {
                        setDescricao(found.nome);
                        setDescontoPercentual(found.descontoPercentual ?? 0);
                      } else {
                        setDescricao("");
                        setDescontoPercentual(0);
                      }
                    }}
                    required
                  >
                    <option value="">📋 ESCOLHER OPÇÃO PRÉ-CADASTRADA...</option>
                    {presetsDisponiveis.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} {p.descontoPercentual > 0 ? `(-${p.descontoPercentual}% DESC.)` : "(SEM DESCONTO)"}
                      </option>
                    ))}
                  </select>
                )}

                {descontoPercentual > 0 && (
                  <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold">
                    <Percent className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Desconto automático aplicado: {descontoPercentual}%</span>
                  </div>
                )}
              </div>
            ) : (
              <input
                ref={descInputRef}
                type="text"
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white p-3 rounded-xl outline-none font-bold text-xs text-slate-800 tracking-wide transition-soft"
                placeholder={
                  tipo === "entrada"
                    ? "Ex: Consumo Equipe"
                    : tipo === "saida"
                    ? "Ex: Sangria Banco"
                    : tipo === "ajuste"
                    ? "Ex: Ajuste Troco / Quebra"
                    : "Nome do cliente devedor (Ex: João Silva)"
                }
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                required
                autoFocus
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider block">
              VALOR DO LANÇAMENTO OU COMPONENTES DA SOMA (R$)
            </label>
            <div className="relative flex gap-2">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-slate-400 font-mono text-xs font-bold">R$</span>
              </div>
              <input
                ref={valueInputRef}
                type="text"
                inputMode="decimal"
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white pl-8 p-3 rounded-xl outline-none font-mono text-xs font-bold text-slate-800 transition-soft"
                placeholder="0.00 (Teclado Enter para acumular)"
                value={inputValue}
                onKeyDown={handleKeyDownValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              <button
                type="button"
                className={`px-3.5 rounded-xl text-white ${theme.btnColor} font-mono font-bold text-xs flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer`}
                onClick={handleAddSomaManual}
                title="Somar valor"
              >
                <Plus className="w-4 h-4" /> Somar
              </button>
            </div>
            <p className="text-[10px] text-slate-400 font-sans italic">
              Você pode somar múltiplos valores neste lançamento. Digite o valor e clique em &quot;Somar&quot;.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10px] font-black text-slate-500 uppercase tracking-wider block">
              Observação (Opcional)
            </label>
            <input
              type="text"
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white p-3 rounded-xl outline-none font-bold text-xs text-slate-800 tracking-wide transition-soft"
              placeholder="Ex: Número do recibo, observação importante..."
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </div>

          {/* SOMA VISOR CARD */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl text-white space-y-2">
            {descontoPercentual > 0 ? (
              <>
                <div className="flex justify-between items-center text-[11px] font-mono border-b border-slate-800 pb-2">
                  <span className="text-slate-400 uppercase font-bold">Valor Somado Normal:</span>
                  <span className="text-slate-200 font-bold">
                    R$ {valorNormalTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] font-mono border-b border-slate-800 pb-2">
                  <span className="text-amber-400 uppercase font-bold">
                    {tipo === "entrada"
                      ? `Desconto (${descontoPercentual}%) → Entradas:`
                      : `Desconto (${descontoPercentual}%):`}
                  </span>
                  <span className="text-amber-400 font-bold">
                    {tipo === "entrada" ? "" : "- "}R$ {valorDesconto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-0.5">
                  <div className="flex flex-col">
                    <span className="font-mono text-[9px] text-emerald-400 uppercase tracking-wide flex items-center gap-1 font-bold">
                      <Calculator className="w-3.5 h-3.5 text-emerald-400" />{" "}
                      {tipo === "entrada"
                        ? "Valor Final Descontado → Vales Pagos"
                        : "Valor Final Descontado"}
                    </span>
                    <span className="font-mono text-[9px] text-slate-400 font-bold uppercase mt-0.5">
                      {contagemTemporaria} {contagemTemporaria === 1 ? "Adição Salva" : "Adições Salvas"}
                    </span>
                  </div>
                  <div className="font-mono text-lg text-emerald-400 font-black tracking-tight">
                    R$ {valorFinalCalculado.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="font-mono text-[9px] text-[#e4ad31] uppercase tracking-wide flex items-center gap-1 font-bold">
                    <Calculator className="w-3.5 h-3.5 text-[#e4ad31]" /> Soma Consolidada
                  </span>
                  <span className="font-mono text-[9px] text-slate-400 font-bold uppercase mt-1">
                    {contagemTemporaria} {contagemTemporaria === 1 ? "Adição Salva" : "Adições Salvas"}
                  </span>
                </div>
                <div className="font-mono text-lg text-emerald-400 font-black tracking-tight">
                  R$ {valorNormalTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </div>
              </div>
            )}
          </div>

          {/* ADDED SUB-VALUES LIST */}
          {adicoes.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 max-h-32 overflow-y-auto">
              <p className="font-mono text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                Lista de Parcelas Somadas:
              </p>
              <div className="space-y-1">
                {adicoes.map((item, index) => (
                  <div key={item.id} className="flex justify-between items-center bg-white border border-slate-200/60 px-2.5 py-1.5 rounded-xl text-[10px] font-mono">
                    <span className="text-slate-400 font-bold">PARCELA #{index + 1}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">R$ {item.valor.toFixed(2)}</span>
                      {item.id !== "initial" && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAddition(item.id)}
                          className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1 rounded-lg transition-soft cursor-pointer"
                          title="Apagar este valor"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions Footer */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                className="bg-slate-100 text-slate-600 hover:bg-slate-200 py-3 rounded-xl font-mono font-bold uppercase text-xs tracking-wider transition-soft cursor-pointer active:scale-95 text-center"
                onClick={onClose}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className={`text-white py-3 rounded-xl font-mono font-black uppercase text-xs tracking-wider shadow-md active:scale-[0.98] transition-soft cursor-pointer text-center ${theme.btnColor}`}
              >
                💾 Salvar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handlePrintOnly}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 py-2.5 rounded-xl font-black uppercase text-[11px] tracking-wider font-mono active:scale-[0.98] transition-soft cursor-pointer flex items-center justify-center gap-1.5 border border-slate-200"
                title="Imprime apenas o cupom prévio sem fechar o formulário"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" /> Apenas Imprimir
              </button>
              <button
                type="button"
                onClick={handleSaveAndPrint}
                className="bg-slate-900 hover:bg-slate-800 text-amber-300 py-2.5 rounded-xl font-black uppercase text-[11px] tracking-wider font-mono active:scale-[0.98] transition-soft cursor-pointer flex items-center justify-center gap-1.5 border border-slate-850 shadow-sm"
                title="Salva o lançamento no caixa e imprime o cupom [Alt + I / F4]"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" /> Salvar e Imprimir [Alt+I]
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
