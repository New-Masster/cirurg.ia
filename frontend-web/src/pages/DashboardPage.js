import React from 'react';
import './DashboardPage.css';

const DashboardPage = ({ userName = "Admin Cirurg.IA", onLogout }) => {
  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="user-info">
          <img
            src="https://ui-avatars.com/api/?name=" alt="Foto do usuário"
            className="user-photo"
            onError={e => e.target.src = '/logo192.png'}
          />
          <div className="user-name">{userName}</div>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li className="active"><span>Dashboard</span></li>
            <li><span>Usuários</span></li>
          </ul>
        </nav>
        <button className="logout-button" onClick={onLogout || (() => alert('Logout simulado!'))}>
          Sair
        </button>
      </aside>
      <main className="dashboard-main">
        <h1>Bem-vindo, {userName}!</h1>
        <p>Você acessou com sucesso o Gerenciador Web do Projeto Cirurg.IA.</p>
        <div className="status-box">
          <p>Status: <strong>Autenticação Concluída</strong></p>
          <p>Próxima Etapa: Gerenciamento de Usuários</p>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;