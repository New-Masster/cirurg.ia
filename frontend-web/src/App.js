import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import './App.css';

function App() {
  // Estado para verificar se o usuário está logado
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState('');
  const [showRoleError, setShowRoleError] = useState(false);

  // Função que será passada para a LoginPage para mudar o estado após o login
  const handleLoginSuccess = async () => {
    setIsAuthenticated(true);
    // Busca dados do usuário autenticado
    const token = localStorage.getItem('userToken');
    if (token) {
      try {
        const response = await fetch('http://localhost:8000/users/me/', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setUserRole(data.role);
          setUserName(data.name || 'Administrador');
        } else {
          setUserRole(null);
        }
      } catch (err) {
        setUserRole(null);
      }
    }
    console.log("Login bem-sucedido! Redirecionando...");
  };

  // Função para simular o logout (opcional por agora)
  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    localStorage.removeItem('userToken');
  };

  // Função para mostrar popup de erro de credenciais
  const handleRoleError = () => {
    setShowRoleError(true);
    setTimeout(() => setShowRoleError(false), 3500);
  };

  return (
    <Router>
      <div className="App">
        {showRoleError && (
          <div style={{
            position: 'fixed',
            top: '32px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#dc3545',
            color: '#fff',
            padding: '16px 32px',
            borderRadius: '10px',
            boxShadow: '0 2px 16px rgba(220,53,69,0.15)',
            zIndex: 9999,
            fontWeight: 'bold',
            fontSize: '1.08rem',
          }}>
            Credenciais insuficientes para acessar o painel administrativo.
          </div>
        )}
        <Routes>
          {/* Rota da Página de Login */}
          <Route 
            path="/login" 
            element={<LoginPage onLoginSuccess={handleLoginSuccess} />} 
          />
          {/* Rota do Dashboard (Protegida e só para admin) */}
          <Route 
            path="/dashboard" 
            element={
              isAuthenticated ? (
                (userRole === 'admin' || userRole === 'super_admin') ? (
                  <DashboardPage userName={userName} onLogout={handleLogout} />
                ) : (
                  handleRoleError(),
                  <Navigate to="/login" replace />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          {/* Rota Raiz: Redireciona para o login por padrão */}
          <Route 
            path="/" 
            element={<Navigate to="/login" replace />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;