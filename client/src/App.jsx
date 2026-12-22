import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DialogProvider } from './components/ui/DialogProvider';
import HomePage from './pages/HomePage';
import PublicTournamentPage from './pages/PublicTournamentPage';
import PublicRegisterPage from './pages/PublicRegisterPage';
import ChangelogRoadmapPage from './pages/ChangelogRoadmapPage';
import LoginPage from './pages/admin/LoginPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminTournamentListPage from './pages/admin/AdminTournamentListPage';
import AdminTournamentDetailPage from './pages/admin/AdminTournamentDetailPage';
import AdminBackupsPage from './pages/admin/AdminBackupsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

export default function App() {
  return (
    <DialogProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/t/:slug" element={<PublicTournamentPage />} />
          <Route path="/t/:slug/register" element={<PublicRegisterPage />} />
          <Route path="/changelog" element={<ChangelogRoadmapPage />} />

          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminTournamentListPage />} />
            <Route path="tournaments/:id" element={<AdminTournamentDetailPage />} />
            <Route path="backups" element={<AdminBackupsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="about" element={<ChangelogRoadmapPage embedded />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </DialogProvider>
  );
}
