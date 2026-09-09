import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthGuard } from './components/AuthGuard';
import { PublicTrackPage } from './pages/PublicTrackPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminOrdersDashboard } from './pages/AdminOrdersDashboard';

export const App: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route
            path="/orders"
            element={
              <AuthGuard>
                <AdminOrdersDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/track"
            element={
              <AuthGuard>
                <PublicTrackPage />
              </AuthGuard>
            }
          />
          <Route path="/" element={<Navigate to="/orders" replace />} />
          <Route path="*" element={<Navigate to="/orders" replace />} />
        </Routes>
      </main>
    </div>
  );
};
