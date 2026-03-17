import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import SubjectPage from './pages/SubjectPage';
import FlashcardsPage from './pages/FlashcardsPage';
import QuizPage from './pages/QuizPage';
import ProgressPage from './pages/ProgressPage';
import SummarizerPage from './pages/SummarizerPage';
import Toast from './components/Toast';

function AppLayout({ children }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">{children}</div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Toast />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected */}
          <Route path="/" element={
            <ProtectedRoute>
              <AppLayout><Dashboard /></AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/subject/:id" element={
            <ProtectedRoute>
              <AppLayout><SubjectPage /></AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/subject/:id/flashcards" element={
            <ProtectedRoute>
              <AppLayout><FlashcardsPage /></AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/subject/:id/quiz" element={
            <ProtectedRoute>
              <AppLayout><QuizPage /></AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/subject/:id/progress" element={
            <ProtectedRoute>
              <AppLayout><ProgressPage /></AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/subject/:id/summarizer" element={
            <ProtectedRoute>
              <AppLayout><SummarizerPage /></AppLayout>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}