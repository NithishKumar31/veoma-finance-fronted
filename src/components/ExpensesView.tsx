import React, { useState, useEffect } from 'react';
import {
  ReceiptText, Plus, Search, Calendar, Upload, FileText,
  DollarSign, TrendingDown, Trash2, X, AlertCircle, Eye, Loader2
} from 'lucide-react';
import { apiClient } from '../services/api';
import { DailyExpense, ExpenseCategory, User } from '../types';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';

interface ExpensesViewProps {
  currentUser: User;
  isQuickModalOpen: boolean;
  onCloseQuickModal: () => void;
  modalOnly?: boolean;
  onExpenseCreated?: () => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  currentUser,
  isQuickModalOpen,
  onCloseQuickModal,
  modalOnly = false,
  onExpenseCreated
}) => {
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [localQuickOpen, setLocalQuickOpen] = useState(false);

  // Daily Summary State
  const [summaryDate, setSummaryDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailySummary, setDailySummary] = useState<any | null>(null);
  const [showDailySummaryModal, setShowDailySummaryModal] = useState(false);

  const getTodayDateString = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Form State
  const [expenseDate, setExpenseDate] = useState(getTodayDateString);
  const [category, setCategory] = useState('Tea');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paidBy, setPaidBy] = useState('Company Account');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUrl, setReceiptUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fallbackCategoryNames = [
    'Tea', 'Snacks', 'Water', 'Petrol / Fuel', 'Maintenance',
    'Courier / Logistics', 'Packaging', 'Tools / Spare Parts', 'Electricity', 'Miscellaneous'
  ];
  const categoryOptions = categories.length > 0
    ? categories.map((c) => c.name)
    : fallbackCategoryNames;

  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const data = await apiClient.listExpenses({
        category: selectedCategory || undefined
      });
      setExpenses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!modalOnly) {
      fetchExpenses();
    }
    apiClient.listCategories().then((cats) => {
      setCategories(cats);
      if (cats.length > 0 && !cats.some((c) => c.name === category)) {
        setCategory(cats[0].name);
      }
    }).catch(console.error);
  }, [selectedCategory, modalOnly]);

  useEffect(() => {
    if (isQuickModalOpen || localQuickOpen) {
      setModalError(null);
    }
  }, [isQuickModalOpen, localQuickOpen]);

  const handleFetchDailySummary = async (dateStr: string) => {
    setSummaryDate(dateStr);
    try {
      const sum = await apiClient.getDailySummary(dateStr);
      setDailySummary(sum);
      setShowDailySummaryModal(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setModalError('Please enter a valid expense amount greater than 0.');
      return;
    }
    if (!description.trim()) {
      setModalError('Please enter a short description for this expense.');
      return;
    }

    setSubmitting(true);
    setModalError(null);
    try {
      let finalReceiptUrl = receiptUrl;
      if (receiptFile) {
        const uploadRes = await apiClient.uploadReceipt(receiptFile);
        finalReceiptUrl = uploadRes.url;
      }

      await apiClient.createExpense({
        expense_date: expenseDate || undefined,
        category,
        description: description.trim(),
        amount: numericAmount,
        payment_method: paymentMethod,
        paid_by: paidBy.trim() || 'Company Account',
        receipt_url: finalReceiptUrl || undefined,
        notes: notes.trim() || undefined
      });

      setExpenseDate(getTodayDateString());
      setDescription('');
      setAmount('');
      setNotes('');
      setReceiptFile(null);
      setReceiptUrl('');
      setModalError(null);
      setLocalQuickOpen(false);
      onCloseQuickModal();
      onExpenseCreated?.();
      if (!modalOnly) {
        fetchExpenses();
      }
    } catch (err: any) {
      setModalError(err.response?.data?.detail || err.message || 'Failed to record expense. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      await apiClient.deleteExpense(id);
      setExpenses((prev) => prev.filter((exp) => exp.id !== id));
      fetchExpenses();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to archive expense');
    }
  };

  const totalFilteredAmount = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  const quickExpenseModal = (isQuickModalOpen || localQuickOpen) && (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ReceiptText size={18} className="text-cyan-400" />
            <h3 className="text-sm font-bold">Quick Daily Expense Entry (&lt; 5s)</h3>
          </div>
          <button
            onClick={() => {
              setLocalQuickOpen(false);
              onCloseQuickModal();
            }}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateExpense} className="p-5 space-y-3 text-xs">
          {modalError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-start space-x-2">
              <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-rose-600" />
              <span className="font-medium">{modalError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium bg-white"
              >
                {categoryOptions.map((catName) => (
                  <option key={catName} value={catName}>{catName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Amount (₹) *</label>
              <input
                type="number"
                min="1"
                step="any"
                required
                placeholder="e.g. 150"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description *</label>
            <input
              type="text"
              required
              placeholder="e.g. Tea & snacks for 3D printer calibration workshop"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expense Date</label>
              <input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Paid By</label>
              <input
                type="text"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg"
            >
              <option value="UPI">UPI (GPay / PhonePe)</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => {
                setLocalQuickOpen(false);
                onCloseQuickModal();
              }}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-sm disabled:opacity-60 inline-flex items-center space-x-1.5 cursor-pointer"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>{submitting ? 'Saving...' : 'Save Expense'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (modalOnly) {
    return <>{quickExpenseModal}</>;
  }

  return (
    <div className="space-y-5">
      {/* Top Action and Reconciliation Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-medium"
          >
            <option value="">All Expense Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          <div className="flex items-center space-x-1.5 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500">Date Reconciliation:</span>
            <input
              type="date"
              value={summaryDate}
              onChange={(e) => handleFetchDailySummary(e.target.value)}
              className="text-xs border-0 bg-transparent text-slate-800 font-semibold focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Filtered Spending</span>
            <span className="text-sm font-bold text-slate-900">{formatCurrency(totalFilteredAmount)}</span>
          </div>

          <button
            onClick={() => setLocalQuickOpen(true)}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-xs"
          >
            <Plus size={15} />
            <span>+ Quick Entry</span>
          </button>
        </div>
      </div>

      {/* Expenses List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3">Code & Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Paid By</th>
                <th className="px-4 py-3">Receipt</th>
                {isSuperAdmin && <th className="px-4 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No expense entries found for this category.
                  </td>
                </tr>
              ) : (
                expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{e.expense_code}</div>
                      <div className="text-[10px] text-slate-400">{formatDate(e.expense_date)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px] uppercase">
                        {e.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-[240px] truncate" title={e.description}>
                      {e.description}
                    </td>
                    <td className="px-4 py-3 font-bold text-rose-600">
                      {formatCurrency(e.amount)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {e.payment_method}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {e.paid_by}
                    </td>
                    <td className="px-4 py-3">
                      {e.receipt_url ? (
                        <a
                          href={e.receipt_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline flex items-center space-x-1"
                        >
                          <FileText size={14} />
                          <span>View</span>
                        </a>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    {isSuperAdmin && (
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteExpense(e.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Archive Expense"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Date-wise Reconciliation Report Modal */}
      {showDailySummaryModal && dailySummary && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Daily Financial Reconciliation</h3>
                <p className="text-xs text-cyan-300">Activity on {dailySummary.date}</p>
              </div>
              <button onClick={() => setShowDailySummaryModal(false)} className="text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Orders Revenue</span>
                  <p className="text-sm font-bold text-slate-900 mt-1">{formatCurrency(dailySummary.total_order_revenue)}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Cash Collected</span>
                  <p className="text-sm font-bold text-emerald-600 mt-1">{formatCurrency(dailySummary.total_payments_collected)}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Daily Expenses</span>
                  <p className="text-sm font-bold text-rose-600 mt-1">{formatCurrency(dailySummary.total_expenses)}</p>
                </div>
                <div className="bg-slate-900 text-white p-3 rounded-lg">
                  <span className="text-[10px] text-cyan-300 uppercase font-semibold">Net Day Result</span>
                  <p className="text-sm font-bold text-cyan-400 mt-1">{formatCurrency(dailySummary.net_day_result)}</p>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                <span className="font-bold text-slate-700 uppercase tracking-wide text-[10px] block">
                  Category Breakdown for {dailySummary.date}
                </span>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(dailySummary.category_breakdown).map(([cat, val]: any) => (
                    <span key={cat} className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium">
                      {cat}: <strong>{formatCurrency(val)}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Entry Drawer / Modal */}
      {quickExpenseModal}
    </div>
  );
};
