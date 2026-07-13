/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Exams from './pages/Exams';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import TestTaker from './pages/TestTaker';
import Result from './pages/Result';
import Leaderboard from './pages/Leaderboard';
import PYQExam from './pages/PYQExam';
import AdminUploadPage from './pages/AdminUploadPage';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="pyq-miscellaneous-2023" element={<PYQExam />} />
          <Route path="wbpscportal/mocktest/:category/:examType/:examId" element={<TestTaker />} />
          <Route path="test/:examId" element={<TestTaker />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="exams" element={<Exams />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route 
              path="admin" 
              element={
                <ProtectedRoute>
                  <Admin />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="admin/upload" 
              element={
                <ProtectedRoute>
                  <AdminUploadPage />
                </ProtectedRoute>
              } 
            />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="test" element={<Exams />} />
            <Route path="result/:attemptId" element={<Result />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
