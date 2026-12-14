import React, { useState, useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { Layout } from './components/Layout';
import { LoginModal } from './components/LoginModal';
import { DashboardView } from './components/DashboardView';
import { OrdersView } from './components/OrdersView';
import { CustomersView } from './components/CustomersView';
import { ExpensesView } from './components/ExpensesView';
import { WorkshopsView } from './components/WorkshopsView';
import { InventoryView } from './components/InventoryView';
import { PrintersView } from './components/PrintersView';
import { GSTView } from './components/GSTView';
import { FinanceView } from './components/FinanceView';
import { ReportsView } from './components/ReportsView';
import { UserManagementView } from './components/UserManagementView';
import { AuditLogsView } from './components/AuditLogsView';
import { SettingsView } from './components/SettingsView';
import { CreateOrderModal } from './components/CreateOrderModal';
import { apiClient } from './services/api';
import { signOut } from 'firebase/auth';
import { auth } from './services/firebase';
import { User } from './types';

function canAccessTab(user: User, tab: string): boolean {
  if (user.role === 'SUPER_ADMIN') return true;
  const perms = user.permissions || {};
  switch (tab) {
    case 'dashboard':
    case 'orders':
    case 'customers':
    case 'expenses':
    case 'inventory':
    case 'printers':
      return true;
    case 'workshops':
      return Boolean(perms.can_manage_workshops);
    case 'gst':
      return Boolean(perms.can_view_gst);
    case 'finance':
      return Boolean(perms.can_view_salaries);
    case 'reports':
      return Boolean(perms.can_view_profits);
    case 'users':
    case 'audit':
    case 'settings':
      return false;
    default:
      return false;
  }
}

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [verifyingAuth, setVerifyingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Global Modals
  const [createOrderModalOpen, setCreateOrderModalOpen] = useState(false);
  const [quickExpenseModalOpen, setQuickExpenseModalOpen] = useState(false);
  const [openCustomerModal, setOpenCustomerModal] = useState(false);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);
  const [successPopup, setSuccessPopup] = useState<{ title: string; subtitle: string } | null>(null);

  const showSuccessPopup = (title: string, subtitle: string) => {
    setSuccessPopup({ title, subtitle });
  };

  useEffect(() => {
    if (!successPopup) return;
    const timer = setTimeout(() => setSuccessPopup(null), 4000);
    return () => clearTimeout(timer);
  }, [successPopup]);

  const handleNavigateToCustomerRegistry = () => {
    setActiveTab('customers');
  };

  useEffect(() => {
    let active = true;
    const verifyExistingSession = async () => {
      const savedUser = localStorage.getItem('veoma_user');
      const savedToken = localStorage.getItem('veoma_token');
      if (!savedUser || !savedToken) {
        if (active) {
          setCurrentUser(null);
          setVerifyingAuth(false);
        }
        return;
      }

      try {
        const verifiedUser = await apiClient.getCurrentUser();
        if (verifiedUser && verifiedUser.is_active !== false) {
          localStorage.setItem('veoma_user', JSON.stringify(verifiedUser));
          if (active) setCurrentUser(verifiedUser);
        } else {
          localStorage.removeItem('veoma_user');
          localStorage.removeItem('veoma_token');
          if (active) setCurrentUser(null);
        }
      } catch {
        localStorage.removeItem('veoma_user');
        localStorage.removeItem('veoma_token');
        if (active) setCurrentUser(null);
      } finally {
        if (active) setVerifyingAuth(false);
      }
    };

    verifyExistingSession();

    const handleAuthChange = () => {
      localStorage.removeItem('veoma_token');
      localStorage.removeItem('veoma_user');
      setCurrentUser(null);
    };

    window.addEventListener('veoma_auth_change', handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener('veoma_auth_change', handleAuthChange);
    };
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('veoma_token');
    localStorage.removeItem('veoma_user');
    signOut(auth).catch(() => { });
    setCurrentUser(null);
  };

  const handleSelectTab = (tab: string) => {
    if (currentUser && canAccessTab(currentUser, tab)) {
      setActiveTab(tab);
    } else {
      setActiveTab('dashboard');
    }
  };

  if (verifyingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-8 py-7 shadow-2xl text-center space-y-4 max-w-xs w-full">
          <div className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center font-extrabold text-white text-2xl shadow-lg border border-white/20" style={{ backgroundColor: '#0f2d6b', color: '#ffffff' }}>
            V
          </div>
          <div className="flex items-center justify-center space-x-2">
            <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-200 text-xs font-semibold tracking-wider uppercase">
              Loading Workspace...
            </p>
          </div>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full w-1/2 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginModal onLoginSuccess={handleLoginSuccess} />;
  }

  const resolvedTab = canAccessTab(currentUser, activeTab) ? activeTab : 'dashboard';

  return (
    <>
      <Layout
        user={currentUser}
        activeTab={resolvedTab}
        setActiveTab={handleSelectTab}
        onLogout={handleLogout}
        onOpenNewOrder={() => setCreateOrderModalOpen(true)}
        onOpenQuickExpense={() => setQuickExpenseModalOpen(true)}
        onNavigateToCustomerRegistry={handleNavigateToCustomerRegistry}
      >
        {resolvedTab === 'dashboard' && <DashboardView refreshKey={dashboardRefreshKey} />}
        {resolvedTab === 'orders' && (
          <OrdersView
            currentUser={currentUser}
            refreshKey={ordersRefreshKey}
            onOpenCreateOrder={() => setCreateOrderModalOpen(true)}
            onNavigateToCustomerRegistry={handleNavigateToCustomerRegistry}
          />
        )}
        {resolvedTab === 'customers' && (
          <CustomersView
            initialOpenRegister={openCustomerModal}
            onRegisterClosed={() => setOpenCustomerModal(false)}
            onNavigateToOrders={() => handleSelectTab('orders')}
          />
        )}
        {resolvedTab === 'expenses' && (
          <ExpensesView
            currentUser={currentUser}
            isQuickModalOpen={quickExpenseModalOpen}
            onCloseQuickModal={() => setQuickExpenseModalOpen(false)}
            onExpenseCreated={() => {
              setDashboardRefreshKey((k) => k + 1);
              showSuccessPopup(
                'Expense Logged Successfully!',
                'Daily expense has been saved and dashboard metrics updated.'
              );
            }}
          />
        )}
        {resolvedTab === 'workshops' && <WorkshopsView />}
        {resolvedTab === 'inventory' && <InventoryView currentUser={currentUser} />}
        {resolvedTab === 'printers' && <PrintersView currentUser={currentUser} />}
        {resolvedTab === 'gst' && <GSTView />}
        {resolvedTab === 'finance' && <FinanceView currentUser={currentUser} />}
        {resolvedTab === 'reports' && <ReportsView />}
        {resolvedTab === 'users' && <UserManagementView />}
        {resolvedTab === 'audit' && <AuditLogsView />}
        {resolvedTab === 'settings' && <SettingsView />}
      </Layout>

      {/* Global Order Creation Modal */}
      <CreateOrderModal
        isOpen={createOrderModalOpen}
        onClose={() => setCreateOrderModalOpen(false)}
        onOrderCreated={() => {
          setOrdersRefreshKey((k) => k + 1);
          setDashboardRefreshKey((k) => k + 1);
          handleSelectTab('orders');
          showSuccessPopup(
            'Order Created Successfully!',
            'New order added and dashboard metrics have been updated.'
          );
        }}
      />

      {/* Global Quick Expense Modal if not on expenses tab */}
      {resolvedTab !== 'expenses' && (
        <ExpensesView
          currentUser={currentUser}
          isQuickModalOpen={quickExpenseModalOpen}
          onCloseQuickModal={() => setQuickExpenseModalOpen(false)}
          modalOnly
          onExpenseCreated={() => {
            setDashboardRefreshKey((k) => k + 1);
            showSuccessPopup(
              'Expense Logged Successfully!',
              'Daily expense has been saved and dashboard metrics updated.'
            );
          }}
        />
      )}

      {/* Success Popup Notification */}
      {successPopup && (
        <div className="fixed top-5 right-5 z-[100] max-w-sm w-full animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-slate-900 text-white rounded-xl shadow-2xl border border-emerald-500/40 p-4 flex items-start space-x-3">
            <div className="p-1.5 rounded-full bg-emerald-500/20 text-emerald-400 flex-shrink-0 mt-0.5">
              <CheckCircle2 size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white">{successPopup.title}</p>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{successPopup.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setSuccessPopup(null)}
              className="text-slate-400 hover:text-white transition cursor-pointer flex-shrink-0"
              aria-label="Close notification"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
