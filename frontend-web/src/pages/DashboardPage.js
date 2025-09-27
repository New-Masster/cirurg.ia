import React from 'react';
import './DashboardPage.css';

const DashboardPage = ({ userName = "Admin Cirurg.IA" }) => {
  return (
    <div className="dashboard-container">
      <h1>Bem-vindo, {userName}!</h1>
      <p>Você acessou com sucesso o Gerenciador Web do Projeto Cirurg.IA.</p>
      
      <div className="status-box">
        <p>Status: **Autenticação Concluída**</p>
        <p>Próxima Etapa: Gerenciamento de Usuários</p>
      </div>
      
      <button 
        className="logout-button"
        // Esta função será implementada depois para fazer o logout
        onClick={() => alert('Logout simulado! Você será redirecionado para o login.')}
      >
        Sair
      </button>
    </div>
  );
};

export default DashboardPage;