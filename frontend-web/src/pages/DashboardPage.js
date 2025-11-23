import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FiUsers, FiUserCheck, FiBookOpen, FiSettings } from 'react-icons/fi';
import NotificationsDropdown from '../components/NotificationsDropdown';
import NotificationsPage from './NotificationsPage';
import InstrumentsSection from '../sections/InstrumentsSection';
import cirurgia from '../assets/cirurgia.svg';
import InstrumentCreateSection from '../sections/InstrumentCreateSection';
import InstrumentEditSection from '../sections/InstrumentEditSection';
import QuizCreateSection from '../sections/QuizCreateSection';
import QuizzesSection from '../sections/QuizzesSection';
import QuizStatsSection from '../sections/QuizStatsSection';
import TrialStatsSection from '../sections/TrialStatsSection';
import QuestionsSection from '../sections/QuestionsSection';
import QuizEditSection from '../sections/QuizEditSection';
import TrialsSection from '../sections/TrialsSection';
import TrialCreateSection from '../sections/TrialCreateSection';
import TrialDetailView from '../components/TrialDetailView';
import './DashboardPage.css';
import { API_BASE_URL } from '../config';

// Componentes de Seção
import UsersSection from '../sections/UsersSection'; 
import UserRegistrationSection from '../sections/UserRegistrationSection'; 
import UserViewSection from '../sections/UserViewSection';
import UserSettingsSection from '../sections/UserSettingsSection';

// Função de Mapeamento para traduzir os 'roles'
const translateRole = (role) => {
  switch (role) {
    case 'estudante':
      return 'Estudante';
    case 'prof_saude':
      return 'Prof. da Saúde';
    case 'estagiario':
      return 'Estagiário';
    case 'super_admin':
      return 'Super Administrador';
    default:
      return role;
  }
};


const DashboardPage = ({ userName = "Admin Cirurg.IA", onLogout }) => {
  const [userStats, setUserStats] = useState({ estudantes: 0, managers: 0 });
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [quizzesCount, setQuizzesCount] = useState(null);
  const [trialsCount, setTrialsCount] = useState(null);
  const [search, setSearch] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [isExiting, setIsExiting] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [sortConfig, setSortConfig] = useState({ column: 'id', direction: 'asc' }); 

  // Função para recarregar a lista de usuários após uma ação de CRUD
  const refetchUsers = () => {
    // Apenas marca como carregando para forçar o useEffect a rodar novamente
    setLoadingStats(true); 
  };


  useEffect(() => {
    // fetch avatar URL for header
    (async () => {
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/users/me/avatar`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.data && res.data.avatar_url) {
          const url = res.data.avatar_url.startsWith('http') ? res.data.avatar_url : `${API_BASE_URL}${res.data.avatar_url}`;
          setAvatarUrl(url);
        }
      } catch (err) {
        // ignore if not found
      }
    })();

    async function fetchUserStats() {
      try {
        const token = localStorage.getItem('userToken');
        // REQUISIÇÃO CORRETA para listar usuários
        const res = await axios.get(`${API_BASE_URL}/users/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
  const users = res.data || [];
  setAllUsers(users);
  const estudantes = users.filter(u => u.role === 'estudante').length;
  const managers = users.filter(u => u.role === 'super_admin' || u.role === 'prof_saude' || u.role === 'estagiario').length;
  setUserStats({ estudantes, managers });
        // fetch quizzes count
        try {
          const resq = await axios.get(`${API_BASE_URL}/quizzes/`, { headers: { Authorization: `Bearer ${token}` } });
          const quizzesList = resq.data || [];
          setQuizzesCount(Array.isArray(quizzesList) ? quizzesList.length : 0);
        } catch (err) {
          console.error('Erro ao buscar quizzes:', err.response ? err.response.data : err.message);
          setQuizzesCount(0);
        }
        // fetch trials count
        try {
          const restr = await axios.get(`${API_BASE_URL}/trials/`, { headers: { Authorization: `Bearer ${token}` } });
          const trialsList = restr.data || [];
          setTrialsCount(Array.isArray(trialsList) ? trialsList.length : 0);
        } catch (err) {
          console.error('Erro ao buscar trilhas:', err.response ? err.response.data : err.message);
          setTrialsCount(0);
        }
      } catch (err) {
        console.error("Erro ao buscar usuários:", err.response ? err.response.data : err.message);
        setAllUsers([]);
      } finally {
        setLoadingStats(false);
      }
    }
    // Roda a função quando o componente é montado ou quando loadingStats é resetado
    if (loadingStats) {
        fetchUserStats();
    }
  }, [loadingStats]); // Dependência ajustada para a nova lógica de recarregamento

  const handleRefreshAvatar = async () => {
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/users/me/avatar`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data && res.data.avatar_url) {
        const url = res.data.avatar_url.startsWith('http') ? res.data.avatar_url : `${API_BASE_URL}${res.data.avatar_url}`;
        setAvatarUrl(url);
      }
    } catch (err) {
      // ignore
    }
  };

  // FUNÇÃO DE ORDENAÇÃO
  const requestSort = (columnName) => {
    let direction = 'asc';
    if (sortConfig.column === columnName && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ column: columnName, direction: direction });
  };
  
  // FUNÇÃO QUE RETORNA A LISTA DE USUÁRIOS ORDENADA
  const sortedUsers = [...allUsers].sort((a, b) => {
    const getComparable = (val) => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'number') return val;
      // normalize strings: remove diacritics and compare lowercase
      try {
        return val.toString().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
      } catch (e) {
        return val.toString().toLowerCase();
      }
    };

    const aValue = getComparable(a[sortConfig.column]);
    const bValue = getComparable(b[sortConfig.column]);

    let comparison = 0;
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      comparison = aValue - bValue;
    } else {
      // string comparison
      comparison = String(aValue).localeCompare(String(bValue), undefined, { sensitivity: 'base', numeric: true });
    }

    return sortConfig.direction === 'asc' ? (comparison === 0 ? 0 : (comparison > 0 ? 1 : -1)) : (comparison === 0 ? 0 : (comparison > 0 ? -1 : 1));
  });

  // Filtra usuários por termo de busca (nome ou email)
  const term = search.trim().toLowerCase();
  const filteredUsers = term
    ? sortedUsers.filter(u => {
        const name = (u.name || '').toString().toLowerCase();
        const email = (u.email || '').toString().toLowerCase();
        return name.includes(term) || email.includes(term);
      })
    : sortedUsers;

  // Cards de estatísticas
  const cards = [
    {
      key: 'usuarios',
  icon: <FiUsers size={32} className="dashboard-icon" />,
      title: 'Estudantes',
      value: loadingStats ? '...' : userStats.estudantes,
      description: 'Usuários com perfil estudante.'
    },
    {
      key: 'managers',
  icon: <FiUserCheck size={32} className="dashboard-icon" />,
      title: 'Gerenciador',
      value: loadingStats ? '...' : userStats.managers,
      description: 'Usuários com acesso ao gerenciador (Profissionais/Estagiários/Super Admin).'
    },
    {
      key: 'quizzes',
  icon: <FiBookOpen size={32} className="dashboard-icon" />,
      title: 'Quizzes',
      value: quizzesCount === null ? '...' : quizzesCount,
      description: 'Quizzes cadastrados no sistema.'
    }
    ,
    {
      key: 'trails',
      icon: <FiBookOpen size={32} className="dashboard-icon" />,
      title: 'Trilhas',
      value: trialsCount === null ? '...' : trialsCount,
      description: 'Trilhas cadastradas no sistema.'
    }
  ];

  const getSectionTitle = (section) => {
    switch (section) {
      case 'dashboard': return 'Dashboard';
      case 'notifications': return 'Solicitações';
      case 'users': return 'Usuários';
      case 'register-user': return 'Cadastro de Usuário';
      case 'view-user': return 'Detalhes do Usuário';
      case 'instruments': return 'Instrumentos';
      case 'quizzes': return 'Quizzes';
      case 'trials': return 'Trilhas';
      case 'questions': return 'Questões';
      case 'settings': return 'Configurações';
      default: return 'Dashboard';
    }
  };

  // Filtro de cards pelo termo de pesquisa
  const filteredCards = cards.filter(card => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      card.title.toLowerCase().includes(term) ||
      card.description.toLowerCase().includes(term)
    );
  });
  
  // Funções de navegação passadas para as seções
  const goToUserList = () => {
    refetchUsers(); // Recarrega a lista ao voltar
    changeSection('users');
  }
  const goToRegister = () => changeSection('register-user');
  const goToViewUser = (user) => {
    setSelectedUser(user);
    changeSection('view-user');
  }

  const goToEditQuiz = (quiz) => {
    setSelectedQuiz({ ...quiz, id: Number(quiz.id) });
    changeSection('edit-quiz');
  }

  const goToQuizStats = (quiz) => {
    setSelectedQuiz({ ...quiz, id: Number(quiz.id) });
    changeSection('quiz-stats');
  }

  const goToTrialStats = (trial) => {
    setSelectedQuiz({ ...trial, id: Number(trial.id) });
    changeSection('trial-stats');
  }

  // changeSection triggers an exit animation before switching
  const changeSection = (newSection) => {
    if (newSection === activeSection) return;
    setIsExiting(true);
    // wait for CSS exit animation (350ms) then switch
    setTimeout(() => {
      setActiveSection(newSection);
      setIsExiting(false);
    }, 350);
  }

  // FUNÇÃO CHAVE: Renderiza a seção correta baseada no estado
  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="section-content-wrapper">
            <h1 className="section-title">Bem-vindo, {userName}!</h1>
            <div className="dashboard-cards-and-users">
              <div className="dashboard-cards-grid">
                {filteredCards.length === 0 ? (
                  <div className="no-cards-msg">Nenhum card encontrado.</div>
                ) : (
                  filteredCards.map(card => (
                    <div className="dashboard-card" key={card.key}>
                      <div className="card-icon">{card.icon}</div>
                      <div className="card-title">{card.title}</div>
                      <div className="card-value">{card.value}</div>
                      <div className="card-desc">{card.description}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Recent users table below the cards */}
              <div className="dashboard-users-card summary-card" style={{marginTop:20}}>
                <div className="users-table-card">
                  <div className="users-table-wrapper">
                    <table className="users-table">
                    <thead>
                      <tr>
                        <th>Nome</th>
                        <th>Email</th>
                        <th>Tipo de acesso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingStats ? (
                        <tr><td colSpan="3">Carregando...</td></tr> 
                      ) : filteredUsers.slice(0, 5).map(u => ( // Mostra apenas os 5 primeiros (filtrados)
                        <tr key={u.id}>
                          <td>{u.name}</td>
                          <td>{u.email}</td>
                          <td>{translateRole(u.role)}</td> 
                        </tr>
                      ))}
                      <tr>
                        <td colSpan="3" style={{textAlign: 'center', paddingTop: '15px'}}>
                            <button className="btn-link" onClick={goToUserList}>
                                Ver Lista Completa ({allUsers.length} total)
                            </button>
                        </td>
                      </tr>
                    </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'users':
        return (
          // Componente UsersSection recebe props para dados, ordenação e a função para Novo Usuário
          <UsersSection 
            loadingStats={loadingStats}
            sortedUsers={filteredUsers}
            sortConfig={sortConfig}
            requestSort={requestSort}
            onNewUserClick={goToRegister}
            onUserAction={refetchUsers} // Passa a função de recarregamento
            onViewUser={goToViewUser}
          />
        );

      case 'view-user':
        return (
          <UserViewSection user={selectedUser} onBack={goToUserList} onUserAction={refetchUsers} />
        );

      case 'register-user':
        return (
          // Componente de Cadastro recebe funções para Cancelar/Salvar e voltar
          <UserRegistrationSection 
            onCancel={goToUserList} 
            onSave={goToUserList} 
          />
        );

      case 'settings':
        return (
          <UserSettingsSection onBack={goToUserList} onAvatarUpdated={handleRefreshAvatar} />
        );

      case 'notifications':
        return (
          <NotificationsPage onBack={goToUserList} />
        );

      case 'quizzes':
        return (
          <QuizzesSection onCreate={() => changeSection('create-quiz')} onBack={goToUserList} onEdit={goToEditQuiz} onViewStats={goToQuizStats} />
        );

      case 'quiz-stats':
        return (
          <QuizStatsSection quizId={selectedQuiz ? selectedQuiz.id : null} onBack={() => changeSection('quizzes')} />
        );

      case 'instruments':
        return (
          <InstrumentsSection onBack={goToUserList} onCreate={() => changeSection('create-instrument')} onEdit={(inst) => { setSelectedQuiz(inst); changeSection('edit-instrument'); }} />
        );

      case 'create-instrument':
        return (
          <InstrumentCreateSection onBack={() => changeSection('instruments')} />
        );

      case 'edit-instrument':
        return (
          <InstrumentEditSection instrumentId={selectedQuiz ? selectedQuiz.id : null} onBack={() => changeSection('instruments')} />
        );

      case 'trials':
        return (
          <TrialsSection onCreate={() => changeSection('create-trial')} onBack={goToUserList} onView={(t) => { setSelectedQuiz(t); changeSection('view-trial'); }} onViewStats={goToTrialStats} />
        );

      case 'trial-stats':
        return (
          <TrialStatsSection trialId={selectedQuiz ? selectedQuiz.id : null} onBack={() => changeSection('trials')} />
        );

      case 'create-trial':
        return (
          <TrialCreateSection onBack={goToUserList} onCreated={() => { changeSection('trials'); }} onCreateQuiz={() => changeSection('create-quiz')} />
        );

      case 'view-trial':
        return (
          <div className="section-content-wrapper">
            <h1>Detalhes da Trilha</h1>
            <div style={{marginTop:12}}>
              <TrialDetailView trialId={selectedQuiz ? selectedQuiz.id : null} onBack={() => changeSection('trials')} onUpdated={() => changeSection('trials')} />
            </div>
          </div>
        );

      case 'questions':
        return (
          <QuestionsSection onBack={goToUserList} />
        );

      case 'create-quiz':
        return (
          <QuizCreateSection onBack={goToUserList} />
        );

      case 'edit-quiz':
        return (
          <QuizEditSection quizId={selectedQuiz ? selectedQuiz.id : null} onBack={goToUserList} onSaved={() => { /* refresh list */ changeSection('quizzes'); }} />
        );

      default:
        return <h2>Seção não encontrada.</h2>;
    }
  };


  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="user-info">
          <img
            src={avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}`}
            alt="Foto do usuário"
            className="user-photo"
            onError={e => e.target.src = '/logo192.png'}
          />
          <div className="user-name">{userName}</div>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li 
              className={activeSection === 'dashboard' ? 'active' : ''}
              onClick={() => changeSection('dashboard')}
            >
              <span>Dashboard</span>
            </li>
            <li 
              className={activeSection === 'users' ? 'active' : ''}
              onClick={() => changeSection('users')}
            >
              <span>Usuários</span> 
            </li>
            <li 
              className={activeSection === 'notifications' ? 'active' : ''}
              onClick={() => changeSection('notifications')}
            >
              <span>Solicitações</span>
            </li>
            <li 
              className={activeSection === 'instruments' ? 'active' : ''}
              onClick={() => changeSection('instruments')}
            >
              <span>Instrumentos</span>
            </li>
            <li 
              className={activeSection === 'quizzes' ? 'active' : ''}
              onClick={() => changeSection('quizzes')}
            >
              <span>Quizzes</span>
            </li>
            <li 
              className={activeSection === 'trials' ? 'active' : ''}
              onClick={() => changeSection('trials')}
            >
              <span>Trilhas</span>
            </li>
            <li 
              className={activeSection === 'questions' ? 'active' : ''}
              onClick={() => changeSection('questions')}
            >
              <span>Questões</span>
            </li>
            {/* Criar Quiz removido do menu lateral: criação agora via seção 'Quizzes' */}
          </ul>
        </nav>
        <button className="logout-button" onClick={onLogout || (() => alert('Logout simulado!'))}>
          Sair
        </button>
      </aside>
      <div className="main-content-area">
        <header className="dashboard-header">
          <div className="header-left">
              <img src={cirurgia} alt="Cirurg.IA" className="header-logo" />
            </div>
          <div className="header-right" style={{display:'flex', gap:8, alignItems:'center'}}>
            <NotificationsDropdown onRefresh={() => { /* noop for now */ }} />
            <button className="user-settings-btn" title="Configurações do usuário" onClick={() => setActiveSection('settings')}>
              <FiSettings size={18} />
            </button>
          </div>
        </header>
        <div className="dashboard-search-bar">
          <span className="page-title">{getSectionTitle(activeSection)}</span>
          <input
            type="text"
            placeholder="Pesquisar..."
            className="search-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="dashboard-content-area">
          <div className="dashboard-main">
        <div className={`section-container ${isExiting ? 'exiting' : ''}`}>
          {renderSection()} 
        </div>
          </div>
          <footer className="dashboard-footer">
            <span className="footer-text">© 2025 Cirurg.IA . Todos os direitos reservados.</span>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;