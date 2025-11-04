import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import './App.css';
import { API_BASE_URL } from './config';

function App() {
  // Estado para verificar se o usuário está logado
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState('');
  const [showRoleError, setShowRoleError] = useState(false);
  const [pendingRoleError, setPendingRoleError] = useState(false);
  const [authChecking, setAuthChecking] = useState(true); // aguardamos restauração da sessão

  useEffect(() => {
    if (pendingRoleError) {
      setShowRoleError(true);
      setTimeout(() => {
        setShowRoleError(false);
        setPendingRoleError(false);
      }, 3500);
    }
  }, [pendingRoleError]);

  // Ao montar a aplicação, tenta restaurar sessão a partir do token salvo
  useEffect(() => {
    const tryRestoreSession = async () => {
      const token = localStorage.getItem('userToken');
      if (!token) {
        // No token: stop the auth checking so the app can render login
        setAuthChecking(false);
        return;
      }
      try {
        const res = await axios.get(`${API_BASE_URL}/users/me/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const isManagerRole = (r) => ['super_admin', 'prof_saude', 'estagiario'].includes(r);
        if (res.data && isManagerRole(res.data.role)) {
          setIsAuthenticated(true);
          setUserRole(res.data.role);
          setUserName(res.data.name || 'Usuário');
        } else {
          // Caso o token seja válido mas não tenha acesso ao gerenciador, limpa o token
          localStorage.removeItem('userToken');
        }
      } catch (err) {
        // Token inválido/expirado: limpa e força login
        localStorage.removeItem('userToken');
        setIsAuthenticated(false);
        setUserRole(null);
        setUserName('');
      }
      finally {
        setAuthChecking(false);
      }
    };
    tryRestoreSession();
  }, []);

  // Função que será passada para a LoginPage para mudar o estado após o login
  const handleLoginSuccess = (userData) => {
    setIsAuthenticated(true);
    setUserRole(userData.role);
    setUserName(userData.name || 'Administrador');
    console.log("Login bem-sucedido! Redirecionando...");
  };

  // Função para simular o logout (opcional por agora)
  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    localStorage.removeItem('userToken');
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
        {/* Enquanto verificamos o token, não renderizamos as rotas para evitar redirects prematuros */}
        {authChecking ? (
          <div style={{padding: '40px', textAlign: 'center'}}>Verificando sessão...</div>
        ) : (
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
                // Permitir acesso apenas para roles de gerência: super_admin, prof_saude, estagiario
                (['super_admin', 'prof_saude', 'estagiario'].includes(userRole)) ? (
                  <DashboardPage userName={userName} onLogout={handleLogout} />
                ) : (
                  <RoleErrorRedirect setPendingRoleError={setPendingRoleError} />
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
        )}

      </div>
    </Router>
  );
}

// Componente auxiliar para disparar o erro e redirecionar
function RoleErrorRedirect({ setPendingRoleError }) {
  useEffect(() => {
    setPendingRoleError(true);
  }, [setPendingRoleError]);
  return <Navigate to="/login" replace />;
}

export default App;