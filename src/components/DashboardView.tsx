import React, { useState, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, Wallet, ShoppingBag,
  CheckCircle2, Clock, Calendar, ArrowUpRight, ShieldCheck,
  AlertCircle, Info, RefreshCw, BarChart2
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { apiClient } from '../services/api';
import { DashboardSummary } from '../types';
import { formatCurrency, formatWeight } from '../utils/formatters';

const COLORS = ['#0f2d6b', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#1e4b96', '#64748b'];

const CustomTrendTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const rev = Number(payload.find((p: any) => p.dataKey === 'revenue')?.value || 0);
  const exp = Number(payload.find((p: any) => p.dataKey === 'expenses')?.value || 0);
  const net = rev - exp;
  return (
    <div className="bg-slate-900/95 backdrop-blur-xs text-white rounded-xl shadow-xl border border-slate-700/80 px-3.5 py-2.5 text-xs min-w-[175px]">
      <p className="font-bold text-slate-200 border-b border-slate-700/80 pb-1.5 mb-2">{label}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center space-x-1.5 text-blue-300">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            <span>Revenue</span>
          </span>
          <span className="font-bold text-white">{formatCurrency(rev)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center space-x-1.5 text-rose-300">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Expenses</span>
          </span>
          <span className="font-bold text-white">{formatCurrency(exp)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 mt-1 border-t border-slate-700/80">
          <span className="text-slate-400 font-medium">Net</span>
          <span className={`font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {net >= 0 ? '+' : ''}{formatCurrency(net)}
          </span>
        </div>
      </div>
    </div>
  );
};

interface DashboardViewProps {
  refreshKey?: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ refreshKey = 0 }) => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState('THIS_MONTH');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [chartMode, setChartMode] = useState<'AREA' | 'BAR'>('AREA');

  const formatAxisCurrency = (val: number) => {
    if (val >= 1000) {
      return `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
    }
    return `₹${val}`;
  };

  const fetchDashboard = async (
    overrideFilter?: string,
    overrideStart?: string,
    overrideEnd?: string
  ) => {
    const activeFilter = overrideFilter ?? filterType;
    const activeStart = overrideStart !== undefined ? overrideStart : customStart;
    const activeEnd = overrideEnd !== undefined ? overrideEnd : customEnd;

    setLoading(true);
    setError(null);
    try {
      const summary = await apiClient.getDashboardSummary(
        activeFilter,
        activeStart || undefined,
        activeEnd || undefined
      );
      setData(summary);
    } catch (err: any) {
      console.error('Failed to load dashboard', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [refreshKey]);

  const handleSelectPreset = (presetId: string) => {
    setFilterType(presetId);
    setCustomStart('');
    setCustomEnd('');
    setIsCustomOpen(false);
    fetchDashboard(presetId, '', '');
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStart || !customEnd) return;
    setFilterType('CUSTOM');
    setIsCustomOpen(false);
    fetchDashboard('CUSTOM', customStart, customEnd);
  };

  const filterButtons = [
    { id: 'TODAY', label: 'Today' },
    { id: 'YESTERDAY', label: 'Yesterday' },
    { id: 'THIS_WEEK', label: 'This Week' },
    { id: 'THIS_MONTH', label: 'This Month' },
    { id: 'LAST_MONTH', label: 'Last Month' },
    { id: 'THIS_YEAR', label: 'This Year' },
  ];

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Status Pill */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            <span className="text-xs font-semibold text-slate-600">Loading business metrics...</span>
          </div>
          <div className="flex space-x-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-7 w-16 bg-slate-100 rounded-lg" />
            ))}
          </div>
        </div>

        {/* KPI Skeleton Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-8 w-8 bg-slate-100 rounded-lg" />
              </div>
              <div className="h-7 w-32 bg-slate-200 rounded" />
              <div className="h-2.5 w-40 bg-slate-100 rounded" />
            </div>
          ))}
        </div>

        {/* Chart Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs h-80 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="h-4 w-44 bg-slate-200 rounded" />
              <div className="h-3 w-64 bg-slate-100 rounded" />
            </div>
            <div className="h-56 bg-slate-50 rounded-lg border border-slate-100" />
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs h-80 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="h-4 w-36 bg-slate-200 rounded" />
              <div className="h-3 w-48 bg-slate-100 rounded" />
            </div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-2 w-3/4 bg-slate-100 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {loading && data && (
        <div className="flex items-center justify-end">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Updating metrics...</span>
          </span>
        </div>
      )}
      {/* Date Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <Calendar size={18} className="text-blue-600" />
          <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
            Reporting Period:
          </span>
          {data && (
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              {data.date_start} to {data.date_end}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => (
            <button
              type="button"
              key={btn.id}
              onClick={() => handleSelectPreset(btn.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filterType === btn.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsCustomOpen(!isCustomOpen)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              filterType === 'CUSTOM' || isCustomOpen
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Custom Range...
          </button>
          <button
            type="button"
            onClick={() => fetchDashboard(filterType, customStart, customEnd)}
            disabled={loading}
            title="Refresh Dashboard Data"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-blue-600' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchDashboard(filterType, customStart, customEnd)}
            className="font-semibold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Custom Date Modal */}
      {isCustomOpen && (
        <form
          onSubmit={handleApplyCustom}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-md flex flex-wrap items-center gap-3"
        >
          <span className="text-xs font-medium text-slate-600">Start Date:</span>
          <input
            type="date"
            required
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
          <span className="text-xs font-medium text-slate-600">End Date:</span>
          <input
            type="date"
            required
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
          >
            Apply Filter
          </button>
        </form>
      )}

      {/* Primary KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Total Revenue Earned
            </span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(data?.total_revenue)}
            </p>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Orders: {formatCurrency(data?.order_revenue)} • Workshops: {formatCurrency(data?.total_workshop_revenue)}
          </p>
        </div>

        {/* Total Business Expenses */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Total Business Expenses
            </span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <TrendingDown size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(data?.total_expenses)}
            </p>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Direct production + Daily + Workshop + Rent + Salaries
          </p>
        </div>

        {/* Gross Contribution */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Gross Contribution
            </span>
            <div className="p-2 rounded-lg bg-cyan-50 text-cyan-600">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(data?.gross_profit)}
            </p>
          </div>
          <p className="text-[11px] text-cyan-600 mt-1">
            Order Profit + Workshop Profit before shared rent & salaries
          </p>
        </div>

        {/* Net Business Profit */}
        <div className="bg-gradient-to-br from-emerald-50/70 via-white to-white p-5 rounded-xl border border-emerald-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
              Net Business Profit
            </span>
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
              <Wallet size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            {data?.can_view_profits ? (
              <p className={`text-2xl font-bold ${(data?.net_business_profit ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                {formatCurrency(data?.net_business_profit)}
              </p>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                Super Admin Restricted
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Gross Contribution minus General Expenses, Rent & Salaries
          </p>
        </div>
      </div>

      {/* Cash Flow vs Receivables & Operational Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Payments Received */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Actual Payments Collected</span>
          <p className="text-xl font-bold text-emerald-600 mt-1">
            {formatCurrency(data?.total_payments_received)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Cash/UPI/Bank tranches received in period</p>
        </div>

        {/* Outstanding Receivables */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Outstanding Receivables</span>
          <p className="text-xl font-bold text-amber-600 mt-1">
            {formatCurrency(data?.outstanding_customer_payments)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Unpaid customer order balances</p>
        </div>

        {/* Order Counts */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">Orders in Period</span>
          <div className="flex items-center space-x-3 mt-1">
            <span className="text-xl font-bold text-slate-900">{data?.total_orders}</span>
            <span className="text-xs text-emerald-600 font-medium">✓ {data?.completed_orders} Done</span>
            <span className="text-xs text-amber-600 font-medium">⏳ {data?.pending_orders} Active</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Active & completed production pipeline</p>
        </div>

        {/* GST Collected */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-medium">GST Tax Collected</span>
          <p className="text-xl font-bold text-blue-600 mt-1">
            {formatCurrency(data?.gst_collected)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Statutory liability (held for tax remittance)</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Revenue vs Expenses Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div className="flex items-start space-x-3">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 mt-0.5">
                <BarChart2 size={18} />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-bold text-slate-900">Daily Revenue vs Expenditure Trend</h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                    Last 14 Days
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Daily revenue compared against business expenses
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {data?.daily_revenue_chart && data.daily_revenue_chart.length > 0 && (
                <div className="hidden sm:flex items-center space-x-2 mr-1">
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-blue-50/80 border border-blue-100 text-[11px] font-semibold text-blue-700">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    <span>
                      {formatCurrency(
                        data.daily_revenue_chart.reduce((s, d: any) => s + Number(d.revenue || 0), 0)
                      )}
                    </span>
                  </span>
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-rose-50/80 border border-rose-100 text-[11px] font-semibold text-rose-700">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>
                      {formatCurrency(
                        data.daily_revenue_chart.reduce((s, d: any) => s + Number(d.expenses || 0), 0)
                      )}
                    </span>
                  </span>
                </div>
              )}

              <div className="bg-slate-100 p-1 rounded-lg flex items-center text-[11px] font-medium border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setChartMode('AREA')}
                  className={`px-2.5 py-1 rounded-md transition-all duration-200 cursor-pointer flex items-center space-x-1 ${
                    chartMode === 'AREA'
                      ? 'bg-white text-blue-600 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TrendingUp size={12} />
                  <span>Trend</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('BAR')}
                  className={`px-2.5 py-1 rounded-md transition-all duration-200 cursor-pointer flex items-center space-x-1 ${
                    chartMode === 'BAR'
                      ? 'bg-white text-blue-600 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart2 size={12} />
                  <span>Bars</span>
                </button>
              </div>
            </div>
          </div>

          <div className="h-64">
            {data?.daily_revenue_chart && data.daily_revenue_chart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                {chartMode === 'AREA' ? (
                  <AreaChart data={data.daily_revenue_chart} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1e4b96" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#1e4b96" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      yAxisId="rev"
                      orientation="left"
                      domain={[0, 'auto']}
                      tick={{ fontSize: 11, fill: '#0f2d6b' }}
                      tickFormatter={formatAxisCurrency}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <YAxis
                      yAxisId="exp"
                      orientation="right"
                      domain={[0, 'auto']}
                      tick={{ fontSize: 11, fill: '#f43f5e' }}
                      tickFormatter={formatAxisCurrency}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip content={<CustomTrendTooltip />} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Area
                      yAxisId="rev"
                      type="monotone"
                      dataKey="revenue"
                      name="Total Revenue"
                      stroke="#0f2d6b"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: '#0f2d6b', stroke: '#ffffff', strokeWidth: 1.5 }}
                      activeDot={{ r: 6, fill: '#0f2d6b', stroke: '#ffffff', strokeWidth: 2 }}
                      fillOpacity={1}
                      fill="url(#colorRev)"
                      isAnimationActive={true}
                      animationDuration={850}
                      animationEasing="ease-out"
                    />
                    <Area
                      yAxisId="exp"
                      type="monotone"
                      dataKey="expenses"
                      name="Total Expenses"
                      stroke="#f43f5e"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: '#f43f5e', stroke: '#ffffff', strokeWidth: 1.5 }}
                      activeDot={{ r: 6, fill: '#f43f5e', stroke: '#ffffff', strokeWidth: 2 }}
                      fillOpacity={1}
                      fill="url(#colorExp)"
                      isAnimationActive={true}
                      animationDuration={850}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={data.daily_revenue_chart} barGap={4} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      yAxisId="rev"
                      orientation="left"
                      domain={[0, 'auto']}
                      tick={{ fontSize: 11, fill: '#0f2d6b' }}
                      tickFormatter={formatAxisCurrency}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <YAxis
                      yAxisId="exp"
                      orientation="right"
                      domain={[0, 'auto']}
                      tick={{ fontSize: 11, fill: '#f43f5e' }}
                      tickFormatter={formatAxisCurrency}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip content={<CustomTrendTooltip />} cursor={{ fill: '#f8fafc' }} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Bar
                      yAxisId="rev"
                      dataKey="revenue"
                      name="Total Revenue"
                      fill="#0f2d6b"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                      isAnimationActive={true}
                      animationDuration={750}
                      animationEasing="ease-out"
                    />
                    <Bar
                      yAxisId="exp"
                      dataKey="expenses"
                      name="Total Expenses"
                      fill="#f43f5e"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                      isAnimationActive={true}
                      animationDuration={750}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-center px-4">
                <BarChart2 size={22} className="text-slate-400 mb-2" />
                <p className="text-xs font-semibold text-slate-600">No Trend Data Yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Daily revenue and expenditure trends will animate here once orders or expenses are recorded.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Expense Category Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Expense Categories</h3>
              <p className="text-xs text-slate-400">Breakdown of operational daily spending</p>
            </div>
            {data?.expense_category_chart && data.expense_category_chart.length > 0 && (
              <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                {formatCurrency(
                  data.expense_category_chart.reduce((sum, item) => sum + Number(item.value || 0), 0)
                )}
              </span>
            )}
          </div>
          <div className="flex-1 flex flex-col justify-center">
            {data?.expense_category_chart && data.expense_category_chart.length > 0 ? (
              (() => {
                const totalSpend = data.expense_category_chart.reduce(
                  (sum, item) => sum + Number(item.value || 0),
                  0
                );
                const sorted = [...data.expense_category_chart].sort(
                  (a, b) => Number(b.value || 0) - Number(a.value || 0)
                );
                return (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {sorted.map((item, index) => {
                      const val = Number(item.value || 0);
                      const pct = totalSpend > 0 ? Math.round((val / totalSpend) * 100) : 0;
                      const color = COLORS[index % COLORS.length];
                      return (
                        <div key={`${item.name}-${index}`} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center space-x-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <span className="font-semibold text-slate-700 truncate">{item.name}</span>
                            </div>
                            <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                              <span className="font-bold text-slate-900">{formatCurrency(val)}</span>
                              <span className="text-[11px] font-medium text-slate-400 w-9 text-right">
                                {pct}%
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()
            ) : (
              <div className="h-64 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center">
                <div className="p-2.5 rounded-full bg-white border border-slate-200 text-slate-400 mb-2">
                  <TrendingDown size={18} />
                </div>
                <p className="text-xs font-semibold text-slate-600">Zero Operational Spend</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Category breakdown will appear here once daily expenses are logged.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Printer Activity Chart */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 mb-1">Printer-Wise Production Activity</h3>
        <p className="text-xs text-slate-400 mb-4">Total estimated filament consumption (grams) per printer</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.printer_activity_chart || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="printer" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `${val}g`} />
              <Tooltip formatter={(value: any) => `${value} grams`} />
              <Bar dataKey="grams" name="Filament Consumed (g)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
