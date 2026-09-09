import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Package, Truck, LogOut, Search, ShieldCheck } from 'lucide-react';
import { getAccessToken, getStoredUser, clearAuthStorage } from '../utils/token';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const token = getAccessToken();
  const user = getStoredUser();

  const handleLogout = () => {
    clearAuthStorage();
    navigate('/login');
  };

  if (!token && location.pathname === '/login') {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to="/orders" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-md shadow-orange-600/20 group-hover:scale-105 transition-transform">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-slate-900 uppercase">
                WHITE STAR CARGO
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-orange-100 text-orange-700 border border-orange-200">
                Admin Tracking
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">Orders & Consignment Dispatch Portal</p>
          </div>
        </Link>

        {/* Navigation Tabs */}
        {token && (
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/orders"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                location.pathname === '/orders' || location.pathname === '/'
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Orders Management</span>
            </Link>

            <Link
              to="/track"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                location.pathname === '/track'
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Live Consignment Tracker</span>
            </Link>

            {/* Admin Profile & Logout */}
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-xs font-black text-orange-600">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="text-left leading-tight hidden md:block">
                  <div className="text-xs font-bold text-slate-800">{user?.name || 'Admin User'}</div>
                  <div className="text-[10px] text-slate-400 capitalize">{user?.role?.toLowerCase() || 'Admin'}</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
