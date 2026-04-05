// App.jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from "./pages/Login";
import DashboardSiswa from "./pages/DashboardSiswa";
import DashboardGuru from "./pages/DashboardGuru"; // 1. Impor DashboardGuru
import AspirasiForm from "./pages/AspirasiForm";
import ProtectedRoute from "./components/Protectedroute";
import { Toaster } from "react-hot-toast";
import './index.css';

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Login />} />
        
        {/* Route Dashboard Siswa */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <DashboardSiswa />
            </ProtectedRoute>
          } 
        />

        {/* 2. Tambahkan Route Dashboard Guru di sini agar navigasi berhasil */}
        <Route 
          path="/dashboard-guru" 
          element={
            <ProtectedRoute>
              <DashboardGuru />
            </ProtectedRoute>
          } 
        />

        <Route 
          path="/buat-aspirasi" 
          element={
            <ProtectedRoute>
              <AspirasiForm />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;
