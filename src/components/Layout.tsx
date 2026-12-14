import React, { useState } from 'react';
import {
  LayoutDashboard, ShoppingBag, Users, ReceiptText, GraduationCap,
  Boxes, Printer, FileText, Banknote, BarChart3, ShieldCheck,
  History, Settings, LogOut, Menu, X, PlusCircle, AlertTriangle, RefreshCw
} from 'lucide-react';
import { User } from '../types';
import { apiClient } from '../services/api';

interface LayoutProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onOpenNewOrder: () => void;
  onOpenQuickExpense: () => void;
  onNavigateToCustomerRegistry?: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  onOpenNewOrder,
  onOpenQuickExpense,
  onNavigateToCustomerRegistry,
  children
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      window.location.reload();
    }, 150);
  };

  const handleSyncFirebase = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncSuccess(false);
    try {
      await apiClient.syncAllToFirebase();
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3000);
    } catch (e) {
      console.error('Firebase manual sync error:', e);
    } finally {
      setSyncing(false);
    }
  };

  const isSuperAdmin = user.role === 'SUPER_ADMIN';
  const perms = user.permissions || {};

  const navItems = [
    { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard, visible: true },
    { id: 'orders', label: 'Order Management', icon: ShoppingBag, visible: true },
    { id: 'customers', label: 'Customers Registry', icon: Users, visible: false },
    { id: 'expenses', label: 'Daily Expenses', icon: ReceiptText, visible: true },
    { id: 'workshops', label: 'Workshops & Training', icon: GraduationCap, visible: isSuperAdmin || perms.can_manage_workshops },
    { id: 'inventory', label: 'Inventory & Filaments', icon: Boxes, visible: true },
    { id: 'printers', label: 'Printer Registry', icon: Printer, visible: true },
    { id: 'gst', label: 'GST Management', icon: FileText, visible: isSuperAdmin || perms.can_view_gst },
    { id: 'finance', label: 'Salaries & Fixed Rent', icon: Banknote, visible: isSuperAdmin || perms.can_view_salaries },
    { id: 'reports', label: 'Financial Reports (P&L)', icon: BarChart3, visible: isSuperAdmin || perms.can_view_profits },
    { id: 'users', label: 'User Management', icon: ShieldCheck, visible: isSuperAdmin },
    { id: 'audit', label: 'Audit Logs', icon: History, visible: isSuperAdmin },
    { id: 'settings', label: 'Company Settings', icon: Settings, visible: false },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile & Tablet Header (< 1024px) */}
      <header className="lg:hidden bg-slate-900 text-white sticky top-0 z-30 shadow-md border-b border-slate-800">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-white text-base flex-shrink-0 shadow-sm border border-white/20" style={{ backgroundColor: '#0f2d6b', color: '#ffffff' }}>
              V
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-sm leading-tight truncate">VEOMA LABS</h1>
              <p className="text-[10px] text-cyan-300 truncate capitalize">
                {activeTab === 'customers'
                  ? 'Customer Registry'
                  : navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 flex-shrink-0">
            <button
              onClick={handleRefresh}
              title="Refresh page"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <RefreshCw size={17} className={isRefreshing ? 'animate-spin text-cyan-400' : ''} />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Quick Action Bar */}
        <div className="px-4 pb-3 grid grid-cols-2 gap-2">
          <button
            onClick={onOpenNewOrder}
            className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-xs border border-slate-600 transition cursor-pointer active:scale-[0.99]"
          >
            <PlusCircle size={14} />
            <span>+ New Order</span>
          </button>
          <button
            onClick={onOpenQuickExpense}
            className="w-full py-2 px-3 bg-slate-800/90 hover:bg-slate-800 text-cyan-300 hover:text-cyan-200 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 border border-slate-700/80 hover:border-cyan-500/40 transition cursor-pointer active:scale-[0.99]"
          >
            <ReceiptText size={14} />
            <span>+ Quick Expense</span>
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } fixed lg:sticky top-0 left-0 z-50 lg:z-30 w-72 lg:w-64 bg-slate-900 text-slate-200 flex-shrink-0 flex flex-col h-screen transition-transform duration-200 ease-out shadow-2xl lg:shadow-xl`}
      >
        <div className="flex flex-col h-full min-h-0">
          {/* Logo Brand Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center font-extrabold text-white text-xl shadow-lg flex-shrink-0 border border-white/20" style={{ backgroundColor: '#0f2d6b', color: '#ffffff' }}>
                V
              </div>
              <div>
                <h1 className="font-bold text-sm tracking-wide text-white uppercase">VEOMA LABS</h1>
                <button
                  onClick={handleSyncFirebase}
                  title="Click to sync all local data to Firebase Cloud"
                  className="flex items-center space-x-1.5 mt-0.5 px-2 py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 text-[10px] text-emerald-300 font-medium transition cursor-pointer border border-emerald-900/60"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${syncing ? 'bg-amber-400 animate-spin' : 'bg-emerald-400 animate-pulse'}`}></span>
                  <span>{syncing ? 'Syncing...' : syncSuccess ? 'Cloud Synced!' : 'Firebase Cloud Sync'}</span>
                  <RefreshCw size={10} className={`text-emerald-400 ${syncing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          {/* User Profile Pill */}
          <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-xl border border-slate-700/60 flex items-center justify-between">
            <div className="overflow-hidden pr-2">
              <p className="text-xs font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-[10px] text-cyan-300 truncate mt-0.5" title={user.email}>{user.email}</p>
              <div className="flex items-center space-x-1.5 mt-1">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${isSuperAdmin ? 'bg-cyan-400' : 'bg-emerald-400'
                    }`}
                />
                <span className="text-[10px] font-medium text-slate-300 uppercase tracking-wider">
                  {isSuperAdmin ? 'Super Admin' : 'Private Workspace'}
                </span>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="px-4 mb-3 space-y-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenNewOrder();
              }}
              className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 shadow-sm border border-slate-600 transition cursor-pointer active:scale-[0.99]"
            >
              <PlusCircle size={15} />
              <span>+ New Order</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenQuickExpense();
              }}
              className="w-full py-2 px-3 bg-slate-800/90 hover:bg-slate-800 text-cyan-300 hover:text-cyan-200 rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 border border-slate-700/80 hover:border-cyan-500/40 transition cursor-pointer active:scale-[0.99]"
            >
              <ReceiptText size={14} />
              <span>+ Quick Expense</span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="px-2 pb-4 space-y-0.5 overflow-y-auto flex-1 min-h-0">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id || (item.id === 'orders' && activeTab === 'customers');
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs transition cursor-pointer ${isActive
                      ? 'bg-white text-slate-900 font-semibold shadow-sm'
                      : 'text-slate-400 font-medium hover:text-slate-100 hover:bg-slate-800/60'
                      }`}
                  >
                    <Icon size={16} className={isActive ? 'text-slate-900' : 'text-slate-400'} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-x-hidden min-h-screen flex flex-col">
        {/* Top bar on laptop & desktop (>= 1024px) */}
        <header className="hidden lg:flex bg-white border-b border-slate-200 px-6 py-3 items-center justify-between gap-4 sticky top-0 z-20 shadow-xs">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-800 capitalize truncate">
              {activeTab === 'customers'
                ? 'Customer Registration & Registry'
                : navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Veoma Labs Business Management System • Location: Tamil Nadu, India
            </p>
          </div>

          <div className="flex items-center space-x-2.5 flex-shrink-0">
            {/* Customer Registry Option with Logo - EXCLUSIVELY on Order Management page */}
            {activeTab === 'orders' && (
              <button
                onClick={() => {
                  if (onNavigateToCustomerRegistry) {
                    onNavigateToCustomerRegistry();
                  } else {
                    setActiveTab('customers');
                  }
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border shadow-xs transition cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
                title="Navigate directly to Customer Registry & Registration"
              >
                <Users size={15} className="text-blue-600" />
                <span>Customer Registry</span>
              </button>
            )}

            {/* Back button when on Customer Registration page */}
            {activeTab === 'customers' && (
              <button
                onClick={() => setActiveTab('orders')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border shadow-xs transition cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
              >
                <ShoppingBag size={15} className="text-blue-600" />
                <span>← Back to Order Management</span>
              </button>
            )}

            <button
              onClick={handleRefresh}
              title="Refresh page and data"
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 hover:text-blue-600 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border border-slate-300 shadow-xs transition cursor-pointer active:scale-95"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-600'} />
              <span>Refresh</span>
            </button>

            <button
              onClick={onOpenNewOrder}
              className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition cursor-pointer active:scale-95"
            >
              <PlusCircle size={15} />
              <span>+ New Order</span>
            </button>
            <button
              onClick={onOpenQuickExpense}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border border-slate-300 hover:border-blue-300 shadow-2xs transition cursor-pointer active:scale-95"
            >
              <ReceiptText size={15} className="text-blue-600" />
              <span>+ Quick Expense</span>
            </button>
          </div>
        </header>

        {/* Dynamic Child Content */}
        <div className="p-3 sm:p-5 lg:p-6 flex-1 min-w-0">{children}</div>
      </main>
    </div>
  );
};
