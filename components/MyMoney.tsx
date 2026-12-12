import React, { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Search,
  Repeat,
  X,
  RotateCcw,
} from 'lucide-react';
import { MoneyTransaction, TransactionType, TransactionCategory } from '../types';
import { formatLocalIsoDate, getPayPeriodKeyForDate, getPayPeriodRange } from '../services/dateService';

interface MyMoneyProps {
  transactions: MoneyTransaction[];
  onSaveTransactions: (updated: MoneyTransaction[]) => void;
}

export const CATEGORY_CONFIG: Record<
  string,
  {
    label: string;
    icon: string;
    color: string;
    barColor: string;
    softBg: string;
    type: 'income' | 'expense' | 'both';
  }
> = {
  stipendio: {
    label: 'Stipendio',
    icon: '💼',
    color: 'text-emerald-700 dark:text-emerald-300',
    barColor: 'bg-emerald-500/80 dark:bg-emerald-400/80',
    softBg: 'bg-emerald-500/10 dark:bg-emerald-400/10',
    type: 'income',
  },
  extra_lavoro: {
    label: 'Extra & Turni',
    icon: '⚡',
    color: 'text-sky-700 dark:text-sky-300',
    barColor: 'bg-sky-500/80 dark:bg-sky-400/80',
    softBg: 'bg-sky-500/10 dark:bg-sky-400/10',
    type: 'income',
  },
  altre_entrate: {
    label: 'Altre Entrate',
    icon: '🎁',
    color: 'text-teal-700 dark:text-teal-300',
    barColor: 'bg-teal-500/80 dark:bg-teal-400/80',
    softBg: 'bg-teal-500/10 dark:bg-teal-400/10',
    type: 'income',
  },
  casa_bollette: {
    label: 'Casa & Bollette',
    icon: '🏠',
    color: 'text-indigo-700 dark:text-indigo-300',
    barColor: 'bg-indigo-500/80 dark:bg-indigo-400/80',
    softBg: 'bg-indigo-500/10 dark:bg-indigo-400/10',
    type: 'expense',
  },
  spesa_cibo: {
    label: 'Spesa & Cibo',
    icon: '🛒',
    color: 'text-amber-700 dark:text-amber-300',
    barColor: 'bg-amber-500/80 dark:bg-amber-400/80',
    softBg: 'bg-amber-500/10 dark:bg-amber-400/10',
    type: 'expense',
  },
  trasporti_auto: {
    label: 'Trasporti & Auto',
    icon: '🚗',
    color: 'text-blue-700 dark:text-blue-300',
    barColor: 'bg-blue-500/80 dark:bg-blue-400/80',
    softBg: 'bg-blue-500/10 dark:bg-blue-400/10',
    type: 'expense',
  },
  svago_tempo_libero: {
    label: 'Svago & Ristoranti',
    icon: '🎉',
    color: 'text-violet-700 dark:text-violet-300',
    barColor: 'bg-violet-500/80 dark:bg-violet-400/80',
    softBg: 'bg-violet-500/10 dark:bg-violet-400/10',
    type: 'expense',
  },
  salute_benessere: {
    label: 'Salute & Benessere',
    icon: '💊',
    color: 'text-rose-700 dark:text-rose-300',
    barColor: 'bg-rose-500/80 dark:bg-rose-400/80',
    softBg: 'bg-rose-500/10 dark:bg-rose-400/10',
    type: 'expense',
  },
  shopping: {
    label: 'Shopping',
    icon: '🛍️',
    color: 'text-pink-700 dark:text-pink-300',
    barColor: 'bg-pink-500/80 dark:bg-pink-400/80',
    softBg: 'bg-pink-500/10 dark:bg-pink-400/10',
    type: 'expense',
  },
  risparmi_investimenti: {
    label: 'Risparmi & Fondo',
    icon: '🐷',
    color: 'text-emerald-700 dark:text-emerald-300',
    barColor: 'bg-emerald-500/80 dark:bg-emerald-400/80',
    softBg: 'bg-emerald-500/10 dark:bg-emerald-400/10',
    type: 'both',
  },
  abbonamenti: {
    label: 'Abbonamenti & Servizi',
    icon: '📱',
    color: 'text-cyan-700 dark:text-cyan-300',
    barColor: 'bg-cyan-500/80 dark:bg-cyan-400/80',
    softBg: 'bg-cyan-500/10 dark:bg-cyan-400/10',
    type: 'expense',
  },
  altro: {
    label: 'Altro',
    icon: '📦',
    color: 'text-slate-600 dark:text-slate-300',
    barColor: 'bg-slate-400/80 dark:bg-slate-400/70',
    softBg: 'bg-slate-500/10 dark:bg-slate-400/10',
    type: 'both',
  },
};

const formatEuro = (val: number) =>
  new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(val));

export const MyMoney: React.FC<MyMoneyProps> = ({ transactions, onSaveTransactions }) => {
  const [todayIso, setTodayIso] = useState<string>(() => formatLocalIsoDate(new Date()));
  const currentActivePeriodKey = useMemo(() => getPayPeriodKeyForDate(todayIso), [todayIso]);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getPayPeriodKeyForDate(new Date()));

  const [showAddModal, setShowAddModal] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>('expense');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('spesa_cibo');
  const [date, setDate] = useState(() => formatLocalIsoDate(new Date()));
  const [isRecurring, setIsRecurring] = useState(false);
  const [note, setNote] = useState('');

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    const syncToday = () => {
      const nextToday = formatLocalIsoDate(new Date());
      setTodayIso((prev) => {
        if (prev !== nextToday) {
          setDate(nextToday);
          const prevPeriod = getPayPeriodKeyForDate(prev);
          const nextPeriod = getPayPeriodKeyForDate(nextToday);
          if (prevPeriod !== nextPeriod) {
            setSelectedMonth((curr) => (curr === prevPeriod ? nextPeriod : curr));
          }
          return nextToday;
        }
        return prev;
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };

    const interval = setInterval(syncToday, 60000);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pageshow', syncToday);
    window.addEventListener('focus', syncToday);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pageshow', syncToday);
      window.removeEventListener('focus', syncToday);
    };
  }, []);

  const monthDate = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    return new Date(y, m - 1, 1);
  }, [selectedMonth]);

  const payPeriod = useMemo(() => {
    return getPayPeriodRange(monthDate.getFullYear(), monthDate.getMonth());
  }, [monthDate]);

  const handlePrevMonth = () => {
    const prev = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
    setSelectedMonth(`${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`);
  };

  const handleNextMonth = () => {
    const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
    setSelectedMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthlyTransactions = useMemo(() => {
    return transactions.filter(
      (t) => t.date && t.date >= payPeriod.startIso && t.date <= payPeriod.endIso
    );
  }, [transactions, payPeriod]);

  const {
    totalIncome,
    totalExpense,
    netBalance,
    categoryTotals,
    savingsRate,
    incomeCount,
    expenseCount,
  } = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incCount = 0;
    let expCount = 0;
    const catMap: Record<string, number> = {};

    monthlyTransactions.forEach((t) => {
      const val = Number(t.amount) || 0;
      if (t.type === 'income') {
        income += val;
        incCount += 1;
      } else {
        expense += val;
        expCount += 1;
        catMap[t.category] = (catMap[t.category] || 0) + val;
      }
    });

    const net = income - expense;
    const rate = income > 0 ? Math.max(0, Math.min(100, Math.round((net / income) * 100))) : 0;

    return {
      totalIncome: income,
      totalExpense: expense,
      netBalance: net,
      categoryTotals: catMap,
      savingsRate: rate,
      incomeCount: incCount,
      expenseCount: expCount,
    };
  }, [monthlyTransactions]);

  const { globalBalance } = useMemo(() => {
    let income = 0;
    let expense = 0;

    transactions.forEach((t) => {
      const val = Number(t.amount) || 0;
      if (t.type === 'income') income += val;
      else expense += val;
    });

    return { globalBalance: income - expense };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return monthlyTransactions
      .filter((t) => {
        if (filterType !== 'all' && t.type !== filterType) return false;
        if (selectedCategoryFilter !== 'all' && t.category !== selectedCategoryFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = t.title.toLowerCase().includes(q);
          const matchNote = t.note?.toLowerCase().includes(q);
          const matchCat = (CATEGORY_CONFIG[t.category]?.label || '').toLowerCase().includes(q);
          return matchTitle || matchNote || matchCat;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [monthlyTransactions, filterType, selectedCategoryFilter, searchQuery]);

  const handleOpenAddModal = (type: TransactionType) => {
    const freshToday = formatLocalIsoDate(new Date());
    setTodayIso(freshToday);
    setModalType(type);
    setCategory(type === 'income' ? 'stipendio' : 'spesa_cibo');
    setAmount('');
    setTitle('');
    setNote('');
    setIsRecurring(false);
    setDate(freshToday);
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(numAmount) || numAmount <= 0 || !title.trim()) return;

    const newTx: MoneyTransaction = {
      id: crypto.randomUUID(),
      date,
      amount: numAmount,
      type: modalType,
      category,
      title: title.trim(),
      note: note.trim() || undefined,
      isRecurring,
    };

    onSaveTransactions([newTx, ...transactions]);
    const txPeriodKey = getPayPeriodKeyForDate(date);
    if (txPeriodKey !== selectedMonth) {
      setSelectedMonth(txPeriodKey);
    }
    setShowAddModal(false);
  };

  const handleDelete = (id: string) => {
    onSaveTransactions(transactions.filter((t) => t.id !== id));
    setDeleteConfirmId(null);
  };

  const monthLabel = monthDate
    .toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
    .replace(/^\w/, (c) => c.toUpperCase());

  const periodRangeLabel = `${payPeriod.start.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'short',
  })} – ${payPeriod.end.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'short',
  })}`;

  const isCurrentPeriod = selectedMonth === currentActivePeriodKey;
  const ringCircumference = 2 * Math.PI * 12;
  const ringOffset = ringCircumference - (savingsRate / 100) * ringCircumference;

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Unified Overview Card: Dynamic Day (Ice-Periwinkle) / Evening (Midnight Indigo-Teal) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#eef4ff] via-[#f4f7fd] to-[#e9f7f3] dark:from-[#151e3b] dark:via-[#182140] dark:to-[#112638] border border-[#c8d8f0] dark:border-indigo-300/[0.14] p-4 sm:p-5 text-slate-900 dark:text-slate-100 shadow-md shadow-indigo-950/[0.05] dark:shadow-xl dark:shadow-black/30 transition-colors duration-500">
        <div className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-indigo-400/[0.12] dark:bg-indigo-400/[0.09] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-emerald-400/[0.12] dark:bg-teal-400/[0.08] blur-3xl" />

        <div className="relative z-10 space-y-4">
          {/* Top Row: Clean Wordmark + Compact Period Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-slate-900/[0.08] dark:border-indigo-200/[0.09]">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-600/10 dark:bg-indigo-400/15 border border-indigo-600/15 dark:border-indigo-300/20 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
                  <Wallet size={18} />
                </div>
                <div>
                  <h1
                    className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight"
                    style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
                  >
                    My Money
                  </h1>
                  <p className="text-[11px] text-slate-600 dark:text-indigo-200/70 leading-tight">
                    Ciclo dal 23 · {transactions.length} movimenti totali
                  </p>
                </div>
              </div>

              {!isCurrentPeriod && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(currentActivePeriodKey)}
                  className="sm:hidden inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 px-2.5 py-1.5 rounded-xl bg-indigo-600/10 dark:bg-indigo-400/15 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw size={12} /> Attuale
                </button>
              )}
            </div>

            {/* Period Navigator */}
            <div className="flex items-center justify-between sm:justify-end gap-2">
              {!isCurrentPeriod && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(currentActivePeriodKey)}
                  className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 px-2.5 py-1.5 rounded-xl hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw size={12} /> Attuale
                </button>
              )}

              <div className="flex items-center justify-between w-full sm:w-auto gap-1 bg-white/80 dark:bg-[#0d1428]/75 border border-[#d4e0f2] dark:border-indigo-200/[0.1] rounded-2xl p-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Periodo precedente"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.06] active:scale-95 transition-all shrink-0"
                >
                  <ChevronLeft size={17} />
                </button>

                <div className="px-2 sm:px-3 text-center min-w-0 flex-1 sm:flex-initial">
                  <div
                    className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
                    style={{ fontFamily: "'Plus Jakarta Sans', 'Outfit', sans-serif" }}
                  >
                    {monthLabel}
                  </div>
                  <div
                    className="text-[10px] text-indigo-700/80 dark:text-cyan-300/80 tabular-nums truncate"
                    title={
                      payPeriod.startShifted
                        ? 'Avvio spostato al primo giorno feriale dopo il 23'
                        : 'Ciclo mensile dal 23'
                    }
                  >
                    {periodRangeLabel}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Periodo successivo"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.06] active:scale-95 transition-all shrink-0"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </div>

          {/* Primary Balance + Quick Actions Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-600 dark:text-indigo-200/70">
                Saldo complessivo · tutti i periodi
              </div>
              <div
                className={`text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums ${
                  globalBalance >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                {globalBalance < 0 ? '-' : ''}
                {formatEuro(globalBalance)} €
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => handleOpenAddModal('income')}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600/10 hover:bg-emerald-600/20 dark:bg-emerald-400/15 dark:hover:bg-emerald-400/25 border border-emerald-600/25 dark:border-emerald-300/25 text-emerald-800 dark:text-emerald-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <Plus size={16} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
                <span>Entrata</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenAddModal('expense')}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-rose-600/10 hover:bg-rose-600/20 dark:bg-rose-400/15 dark:hover:bg-rose-400/25 border border-rose-600/25 dark:border-rose-300/25 text-rose-800 dark:text-rose-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <Plus size={16} className="text-rose-700 dark:text-rose-300 shrink-0" />
                <span>Spesa</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact 4-Card KPI Strip: Soft Porcelain (Day) / Twilight Indigo (Evening) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Saldo Netto del Periodo */}
        <div className="rounded-2xl bg-[#f4f7fc] dark:bg-[#161f3b]/90 border border-[#d6e0f0] dark:border-indigo-200/[0.09] shadow-sm shadow-indigo-950/[0.03] dark:shadow-none p-3.5 sm:p-4 flex flex-col justify-between gap-2 transition-colors duration-500">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-indigo-200/70 truncate">
              Saldo periodo
            </span>
            <Wallet
              size={15}
              className={
                netBalance >= 0
                  ? 'text-emerald-600 dark:text-emerald-300/80 shrink-0'
                  : 'text-rose-600 dark:text-rose-300/80 shrink-0'
              }
            />
          </div>
          <div>
            <div
              className={`text-lg sm:text-xl font-bold tracking-tight tabular-nums ${
                netBalance >= 0
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              {netBalance > 0 ? '+' : netBalance < 0 ? '-' : ''}
              {formatEuro(netBalance)} €
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {netBalance >= 0 ? 'In attivo' : 'In disavanzo'}
            </div>
          </div>
        </div>

        {/* Entrate */}
        <div className="rounded-2xl bg-[#f4f7fc] dark:bg-[#161f3b]/90 border border-[#d6e0f0] dark:border-indigo-200/[0.09] shadow-sm shadow-indigo-950/[0.03] dark:shadow-none p-3.5 sm:p-4 flex flex-col justify-between gap-2 transition-colors duration-500">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-indigo-200/70 truncate">
              Entrate
            </span>
            <ArrowUpRight size={15} className="text-emerald-600 dark:text-emerald-300/80 shrink-0" />
          </div>
          <div>
            <div className="text-lg sm:text-xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
              +{formatEuro(totalIncome)} €
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
              {incomeCount} {incomeCount === 1 ? 'voce' : 'voci'}
            </div>
          </div>
        </div>

        {/* Uscite */}
        <div className="rounded-2xl bg-[#f4f7fc] dark:bg-[#161f3b]/90 border border-[#d6e0f0] dark:border-indigo-200/[0.09] shadow-sm shadow-indigo-950/[0.03] dark:shadow-none p-3.5 sm:p-4 flex flex-col justify-between gap-2 transition-colors duration-500">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-indigo-200/70 truncate">
              Uscite
            </span>
            <ArrowDownRight size={15} className="text-rose-600 dark:text-rose-300/80 shrink-0" />
          </div>
          <div>
            <div className="text-lg sm:text-xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
              -{formatEuro(totalExpense)} €
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
              {expenseCount} {expenseCount === 1 ? 'voce' : 'voci'}
            </div>
          </div>
        </div>

        {/* Tasso di Risparmio con micro-anello SVG */}
        <div className="rounded-2xl bg-[#f4f7fc] dark:bg-[#161f3b]/90 border border-[#d6e0f0] dark:border-indigo-200/[0.09] shadow-sm shadow-indigo-950/[0.03] dark:shadow-none p-3.5 sm:p-4 flex flex-col justify-between gap-2 transition-colors duration-500">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-indigo-200/70 truncate">
              Risparmio
            </span>
            <svg
              className="w-7 h-7 -rotate-90 shrink-0 text-amber-500 dark:text-amber-300"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <circle
                cx="16"
                cy="16"
                r="12"
                fill="none"
                className="stroke-slate-300/80 dark:stroke-white/10"
                strokeWidth="3"
              />
              <circle
                cx="16"
                cy="16"
                r="12"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.9"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-bold tracking-tight tabular-nums text-amber-700 dark:text-amber-300">
              {savingsRate}%
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {totalIncome > 0 ? 'Margine entrate' : 'Nessuna entrata'}
            </div>
          </div>
        </div>
      </section>

      {/* Ripartizione Spese: Clean Single-Elevation Card */}
      {Object.keys(categoryTotals).length > 0 && (
        <section className="rounded-3xl bg-[#f4f7fc] dark:bg-[#161f3b]/90 border border-[#d6e0f0] dark:border-indigo-200/[0.09] shadow-sm shadow-indigo-950/[0.03] dark:shadow-none p-4 sm:p-5 space-y-3.5 transition-colors duration-500">
          <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/90 dark:border-indigo-200/[0.08] pb-2.5">
            <h2
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              Ripartizione spese
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Totale -{formatEuro(totalExpense)} €
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {Object.entries(categoryTotals)
              .sort(([, a], [, b]) => b - a)
              .map(([catKey, sum]) => {
                const conf = CATEGORY_CONFIG[catKey] || CATEGORY_CONFIG.altro;
                const pct = totalExpense > 0 ? Math.round((sum / totalExpense) * 100) : 0;
                return (
                  <div key={catKey} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-medium truncate">
                        <span className="text-sm leading-none">{conf.icon}</span>
                        <span className="truncate">{conf.label}</span>
                      </span>
                      <span className="tabular-nums shrink-0 text-slate-900 dark:text-slate-200 font-semibold">
                        -{formatEuro(sum)} €{' '}
                        <span className="text-slate-500 dark:text-slate-400 font-normal ml-1">
                          {pct}%
                        </span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-200/80 dark:bg-[#0d1428]/80 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`${conf.barColor} h-full rounded-full transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Movimenti List: Compact Hairline-Divided Ledger */}
      <section className="rounded-3xl bg-[#f4f7fc] dark:bg-[#161f3b]/90 border border-[#d6e0f0] dark:border-indigo-200/[0.09] shadow-sm shadow-indigo-950/[0.03] dark:shadow-none p-4 sm:p-5 space-y-4 transition-colors duration-500">
        <div className="flex flex-col gap-3 border-b border-slate-200/90 dark:border-indigo-200/[0.08] pb-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              Movimenti · {monthLabel}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredTransactions.length}{' '}
              {filteredTransactions.length === 1 ? 'movimento' : 'movimenti'} · {periodRangeLabel}
            </span>
          </div>

          {/* Segmented Filter + Search + Category */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <div className="grid grid-cols-3 sm:inline-flex bg-[#e6edf8] dark:bg-[#0e1529]/80 border border-[#d0dced] dark:border-indigo-200/[0.08] rounded-xl p-1 shrink-0">
              {(
                [
                  { id: 'all', label: 'Tutti' },
                  { id: 'income', label: 'Entrate' },
                  { id: 'expense', label: 'Uscite' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    filterType === tab.id
                      ? 'bg-white dark:bg-[#232f56] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0">
              <div className="relative min-w-0">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="Cerca movimento..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full max-w-full min-w-0 h-10 pl-8 pr-3 bg-white/90 dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.1] rounded-xl text-sm sm:text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors"
                />
              </div>

              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="w-full max-w-full min-w-0 h-10 px-3 bg-white/90 dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.1] rounded-xl text-sm sm:text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors appearance-none"
              >
                <option value="all">Tutte le categorie</option>
                {Object.entries(CATEGORY_CONFIG).map(([k, c]) => (
                  <option key={k} value={k}>
                    {c.icon} {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Transactions Ledger Rows */}
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-[#0e1529]/80 border border-[#d6e0f0] dark:border-indigo-200/[0.08] flex items-center justify-center mx-auto text-slate-500 dark:text-slate-400">
              <Wallet size={20} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Nessun movimento in questo periodo
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Registra un'entrata o una spesa per iniziare il conteggio dal 23.
              </p>
            </div>
            <div className="pt-1 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenAddModal('income')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-200 text-xs font-medium hover:bg-emerald-600/20 dark:hover:bg-emerald-400/25 transition-colors"
              >
                + Aggiungi entrata
              </button>
              <button
                type="button"
                onClick={() => handleOpenAddModal('expense')}
                className="px-3.5 py-2 rounded-xl bg-rose-600/10 dark:bg-rose-400/15 text-rose-800 dark:text-rose-200 text-xs font-medium hover:bg-rose-600/20 dark:hover:bg-rose-400/25 transition-colors"
              >
                + Aggiungi spesa
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-indigo-200/[0.07]">
            {filteredTransactions.map((t) => {
              const conf = CATEGORY_CONFIG[t.category] || CATEGORY_CONFIG.altro;
              const isIncome = t.type === 'income';
              const [ty, tm, td] = t.date.split('-').map(Number);
              const formattedDate = new Date(ty, tm - 1, td).toLocaleDateString('it-IT', {
                day: '2-digit',
                month: 'short',
              });

              return (
                <div
                  key={t.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 ${conf.softBg}`}
                    >
                      {conf.icon}
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {t.title}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <span className="truncate">{conf.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0 tabular-nums">{formattedDate}</span>
                        {t.isRecurring && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300/90 shrink-0">
                              <Repeat size={10} /> Ricorrente
                            </span>
                          </>
                        )}
                        {t.note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-slate-400 dark:text-slate-500">{t.note}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={`text-sm sm:text-base font-bold tracking-tight tabular-nums ${
                        isIncome
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatEuro(t.amount)} €
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(t.id)}
                      aria-label="Elimina movimento"
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 transition-colors sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-md z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto pb-0 sm:pb-8">
          <div className="bg-[#f7f9fe] dark:bg-[#141c35] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-w-lg w-full border border-[#d0dced] dark:border-indigo-200/[0.12] shadow-2xl max-h-[88vh] flex flex-col">
            <div className="w-10 h-1 bg-slate-300 dark:bg-indigo-200/20 rounded-full mx-auto mb-3 sm:hidden" />

            <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-indigo-200/[0.1] pb-3 shrink-0">
              <h3
                className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                {modalType === 'income' ? (
                  <>
                    <ArrowUpRight size={20} className="text-emerald-600 dark:text-emerald-300" /> Nuova entrata
                  </>
                ) : (
                  <>
                    <ArrowDownRight size={20} className="text-rose-600 dark:text-rose-300" /> Nuova spesa
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Chiudi"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.06] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 overflow-y-auto pt-3 pb-2">
              <div className="grid grid-cols-2 gap-1.5 bg-[#e6edf8] dark:bg-[#0d1428]/80 p-1 rounded-2xl border border-[#d0dced] dark:border-indigo-200/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setModalType('income');
                    setCategory('stipendio');
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                    modalType === 'income'
                      ? 'bg-emerald-600/15 dark:bg-emerald-400/20 text-emerald-800 dark:text-emerald-200 border border-emerald-600/25 dark:border-emerald-300/25'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  + Entrata
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalType('expense');
                    setCategory('spesa_cibo');
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                    modalType === 'expense'
                      ? 'bg-rose-600/15 dark:bg-rose-400/20 text-rose-800 dark:text-rose-200 border border-rose-600/25 dark:border-rose-300/25'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  - Spesa
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Importo (€)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 font-semibold text-base">
                    €
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0.00"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full max-w-full min-w-0 h-12 pl-9 pr-4 bg-white dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.12] rounded-2xl text-lg font-bold text-slate-900 dark:text-white tabular-nums outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Descrizione
                </label>
                <input
                  type="text"
                  placeholder={
                    modalType === 'income'
                      ? 'es. Stipendio mese, Extra'
                      : 'es. Spesa supermercato, Cena'
                  }
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full max-w-full min-w-0 h-[46px] px-3.5 bg-white dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.12] rounded-2xl text-base sm:text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                <div className="min-w-0 w-full overflow-hidden">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                    className="w-full max-w-full min-w-0 h-[46px] px-3 bg-white dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.12] rounded-2xl text-base sm:text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors appearance-none"
                  >
                    {Object.entries(CATEGORY_CONFIG)
                      .filter(([, conf]) => conf.type === modalType || conf.type === 'both')
                      .map(([k, conf]) => (
                        <option key={k} value={k}>
                          {conf.icon} {conf.label}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="min-w-0 w-full overflow-hidden">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full max-w-full min-w-0 h-[46px] px-3 bg-white dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.12] rounded-2xl text-base sm:text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors appearance-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 rounded-2xl bg-white/80 dark:bg-[#0e1529]/60 border border-[#d6e0f0] dark:border-indigo-200/[0.08] cursor-pointer hover:bg-white dark:hover:bg-[#1c2647] transition-colors">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 bg-white dark:bg-slate-900 border-slate-400 dark:border-slate-600"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  Spesa o entrata{' '}
                  <strong className="text-slate-900 dark:text-slate-100">fissa o ricorrente</strong>
                </span>
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Note aggiuntive (opzionale)
                </label>
                <input
                  type="text"
                  placeholder="Dettagli extra..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full max-w-full min-w-0 h-[46px] px-3.5 bg-white dark:bg-[#0e1529]/80 border border-[#cfdbee] dark:border-indigo-200/[0.12] rounded-2xl text-base sm:text-sm text-slate-900 dark:text-slate-200 outline-none focus:border-indigo-500/60 dark:focus:border-indigo-400/60 transition-colors"
                />
              </div>

              <div className="flex gap-2.5 pt-2 pb-4 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 h-12 rounded-2xl bg-slate-200/80 dark:bg-[#1e294a] text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-200 dark:hover:bg-[#26345d] transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className={`flex-1 h-12 rounded-2xl font-semibold text-sm transition-all active:scale-[0.98] ${
                    modalType === 'income'
                      ? 'bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500/90 dark:hover:bg-emerald-400 text-white dark:text-slate-950'
                      : 'bg-rose-600 hover:bg-rose-500 dark:bg-rose-500/90 dark:hover:bg-rose-400 text-white'
                  }`}
                >
                  Salva
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-md z-[60] flex items-center justify-center p-4 pb-24 md:pb-8">
          <div className="bg-[#f7f9fe] dark:bg-[#141c35] rounded-3xl p-6 max-w-sm w-full border border-[#d0dced] dark:border-indigo-200/[0.12] shadow-2xl space-y-4 text-center">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 dark:bg-rose-400/15 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
              <Trash2 size={20} />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Eliminare questo movimento?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verrà rimosso permanentemente dal tuo registro locale.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 h-11 rounded-2xl bg-slate-200/80 dark:bg-[#1e294a] text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-200 dark:hover:bg-[#26345d] transition-colors"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="flex-1 h-11 rounded-2xl bg-rose-600 dark:bg-rose-500/90 text-white font-semibold text-sm hover:bg-rose-500 transition-colors"
              >
                Elimina
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyMoney;
