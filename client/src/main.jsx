import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Shell, ProtectedRoute, GuestRoute } from './components/Layout';
import { Login, Register } from './pages/AuthPages';
import ProviderHome from './pages/ProviderHome';
import ProfileEditor from './pages/ProfileEditor';
import AdminOverview from './pages/AdminOverview';
import AdminProviders from './pages/AdminProviders';
import AdminProviderDetail from './pages/AdminProviderDetail';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Shell />}>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>
            <Route element={<ProtectedRoute role="provider" />}>
              <Route path="/provider" element={<ProviderHome />} />
              <Route path="/provider/profile" element={<ProfileEditor />} />
            </Route>
            <Route element={<ProtectedRoute role="admin" />}>
              <Route path="/admin" element={<AdminOverview />} />
              <Route path="/admin/providers" element={<AdminProviders />} />
              <Route path="/admin/providers/:id" element={<AdminProviderDetail />} />
            </Route>
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
