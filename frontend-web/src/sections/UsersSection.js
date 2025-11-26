import React, { useState } from 'react';
import { FiEdit, FiPlus, FiEye } from 'react-icons/fi';
import axios from 'axios';
import { ReactComponent as DesativarUsuarioIcon } from '../assets/icons/desativar_usuario.svg';
import { ReactComponent as AtivarUsuarioIcon } from '../assets/icons/ativar_usuario.svg';
import escudoDesativarIcon from '../assets/icons/escudo_desativar_usuario.svg';
import escudoAtivarIcon from '../assets/icons/escudo_ativar_usuario.svg';

import EditUserModal from '../components/EditUserModal';
import PasswordConfirmModal from '../components/PasswordConfirmModal';
import { API_BASE_URL } from '../config';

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

const UsersSection = ({
  loadingStats,
  sortedUsers,
  sortConfig = { column: '', direction: '' },
  requestSort,
  onNewUserClick,
  onUserAction,
  onViewUser
}) => {
  const [userToEdit, setUserToEdit] = useState(null);
  const [nameFilter, setNameFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showFilterName, setShowFilterName] = useState(false);
  const [showFilterRole, setShowFilterRole] = useState(false);

  // Estado para modal de confirmação de senha
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordModalLoading, setPasswordModalLoading] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState('');
  const [pendingAction, setPendingAction] = useState(null);

  // Abre modal de edição após validações
  const handleEditClick = (user) => {
    const isInactive = (user.is_active === false || user.is_active === 'false');
    if (user.role === 'super_admin' || isInactive) {
      alert("Ação negada: usuário não pode ser editado.");
      return;
    }
    setUserToEdit(user);
  };

  // Abre modal de senha para confirmar inativação
  const handleDeleteClick = (user) => {
    const isInactive = (user.is_active === false || user.is_active === 'false');
    if (user.role === 'super_admin' || isInactive) {
      alert("Ação negada: usuário não pode ser inativado.");
      return;
    }
    setPendingAction({ type: 'delete', user });
    setPasswordModalError('');
    setPasswordModalOpen(true);
    
  };

  // Abre modal de senha para confirmar reativação
  const handleReactivateClick = (user) => {
    const isInactive = (user.is_active === false || user.is_active === 'false');
    if (!isInactive) {
      alert('Usuário já está ativo.');
      return;
    }
    setPendingAction({ type: 'reactivate', user });
    setPasswordModalError('');
    setPasswordModalOpen(true);
    
  };

  // Callback do EditUserModal para solicitar confirmação de senha
  const handleEditRequestConfirm = (payload) => {
    setPendingAction({ type: 'edit', user: { ...userToEdit, _payload: payload } });
    setPasswordModalError('');
    setPasswordModalOpen(true);
    setUserToEdit(null);
  };

  // Confirmação de senha antes de executar ações sensíveis
  const handleConfirmPassword = async (password) => {
    setPasswordModalLoading(true);
    setPasswordModalError('');
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/check-password/`, { password }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setPasswordModalOpen(false);
      setPasswordModalLoading(false);

      // Executa ação após confirmação de senha
      if (pendingAction?.type === 'delete') {
        handleDeleteConfirmed(pendingAction.user);
      } else if (pendingAction?.type === 'reactivate') {
        try {
          const REACTIVATE_URL = `${API_BASE_URL}/admin/users/${pendingAction.user.id}/reactivate`;
          await axios.patch(REACTIVATE_URL, null, { headers: { Authorization: `Bearer ${token}` } });
          if (onUserAction) onUserAction();
          alert(`Usuário ${pendingAction.user.name} reativado com sucesso.`);
        } catch (err) {
          console.error('Erro ao reativar usuário:', err.response ? err.response.data : err.message);
          if (err.response && (err.response.status === 401 || err.response.status === 403)) {
            alert('Você não tem permissão para reativar este usuário ou sua sessão expirou. Faça login novamente.');
          } else {
            alert('Falha ao reativar usuário. Veja console para mais detalhes.');
          }
        }
      } else if (pendingAction?.type === 'edit') {
        const payload = pendingAction.user._payload || {};
        const UPDATE_URL = `${API_BASE_URL}/admin/users/${pendingAction.user.id}`;
        try {
          const response = await axios.put(UPDATE_URL, payload, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
          });
          alert(`Usuário ${response.data.name} atualizado com sucesso!`);
          if (onUserAction) onUserAction();
        } catch (err) {
          console.error('Erro ao atualizar usuário:', err.response ? err.response.data : err.message);
          alert('Falha ao atualizar usuário. Veja console para detalhes.');
        }
      }
      setPendingAction(null);
    } catch (err) {
      setPasswordModalError('Senha incorreta');
      setPasswordModalLoading(false);
    }
  };

  // Executa inativação no backend após confirmação
  const handleDeleteConfirmed = (user) => {
    (async () => {
      const token = localStorage.getItem('userToken');
      try {
  const DEACTIVATE_URL = `${API_BASE_URL}/admin/users/${user.id}/deactivate`;
  await axios.patch(DEACTIVATE_URL, null, { headers: { Authorization: `Bearer ${token}` } });
        if (onUserAction) onUserAction();
  alert(`Usuário ${user.name} (ID: ${user.id}) inativado com sucesso.`);
      } catch (err) {
        console.error('Erro ao inativar usuário:', err.response ? err.response.data : err.message);
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          alert('Você não tem permissão para inativar este usuário ou sua sessão expirou. Faça login novamente.');
        } else {
          alert('Falha ao inativar usuário. Veja console para mais detalhes.');
        }
      }
    })();
  };

  return (
    <div className="users-content-wrapper">
      <div className="section-header-actions">
        <h1 className="section-title">Gerenciamento de Usuários</h1>
        <button
          className="new-user-button"
          onClick={onNewUserClick}
        >
          <FiPlus size={18} /> Novo Usuário
        </button>
      </div>

      <div className="dashboard-users-card full-width-card">
        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>Matrícula</th>
                <th>
                  <div className="th-header">
                    <span
                      className="th-title"
                      onClick={() => setShowFilterName(s => !s)}
                      role="button"
                      tabIndex={0}
                    >
                      Nome
                    </span>
                    <button
                      className="th-sort-btn"
                      onClick={(e) => { e.stopPropagation(); requestSort('name'); }}
                      aria-label="Ordenar por nome"
                    >
                      {sortConfig.column === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '⇅'}
                    </button>
                  </div>
                </th>
                <th>
                  <div className="th-header">
                    <span
                      className="th-title"
                      onClick={() => setShowFilterRole(s => !s)}
                      role="button"
                      tabIndex={0}
                    >
                      Tipo de acesso
                    </span>
                    <button
                      className="th-sort-btn"
                      onClick={(e) => { e.stopPropagation(); requestSort('role'); }}
                      aria-label="Ordenar por Tipo de acesso"
                    >
                      {sortConfig.column === 'role' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '⇅'}
                    </button>
                  </div>
                </th>
                <th>Ações</th>
              </tr>
              {(showFilterName || showFilterRole) && (
                <tr className="filters-row">
                  <td>
                    {/* filtro por matrícula */}
                    <input
                      className="column-filter"
                      type="text"
                      placeholder="Filtrar por matrícula..."
                      value={nameFilter /* reuse nameFilter input for simplicity */}
                      onChange={(e) => setNameFilter(e.target.value)}
                    />
                  </td>
                  <td>
                    {showFilterName && (
                      <input
                        className="column-filter"
                        type="text"
                        placeholder="Filtrar por nome..."
                        value={nameFilter}
                        onChange={(e) => setNameFilter(e.target.value)}
                      />
                    )}
                  </td>
                  <td>
                    {showFilterRole && (
                      <select
                        className="column-filter"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                      >
                        <option value="">Todos</option>
                        <option value="estudante">Estudante</option>
                        <option value="prof_saude">Prof. da Saúde</option>
                        <option value="estagiario">Estagiário</option>
                        <option value="super_admin">Super Administrador</option>
                      </select>
                    )}
                  </td>
                  <td></td>
                </tr>
              )}
            </thead>
            <tbody>
              {loadingStats ? (
                <tr><td colSpan="4">Carregando...</td></tr>
              ) : (
                (() => {
                  // apply client-side filters
                  const normalize = (s) => ((s || '').toString().normalize && (s || '').toString().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()) || (s || '').toString().toLowerCase();
                  const visibleUsers = (sortedUsers || []).filter(u => {
                    const matchesName = nameFilter ? normalize(u.name).includes(normalize(nameFilter)) : true;
                    const matchesRole = roleFilter ? (u.role || '') === roleFilter : true;
                    return matchesName && matchesRole;
                  });

                  if (visibleUsers.length === 0) {
                    return <tr><td colSpan="4">Nenhum usuário encontrado.</td></tr>;
                  }

                  return visibleUsers.map(u => {
                    const isSuperAdmin = u.role === 'super_admin';
                    const isInactive = (u.is_active === false || u.is_active === 'false');

                    return (
                      <tr key={u.id}>
                        <td style={{fontFamily: 'monospace', color:'#374151'}}>{u.matricula || ''}</td>
                        <td>
                          {u.name} {isInactive && <span style={{color: 'red', marginLeft: 8}}>[INATIVO]</span>}
                        </td>
                        <td>{translateRole(u.role)}</td>
                        <td className="actions-cell">
                          <button
                            className="action-btn view-btn"
                            onClick={() => onViewUser && onViewUser(u)}
                            title="Visualizar Usuário"
                          >
                            <FiEye size={16} />
                          </button>
                          <button
                            className="btn-icon"
                            onClick={() => handleEditClick(u)}
                            title={isSuperAdmin ? "Não Editável" : isInactive ? "Usuário inativo" : "Editar Credenciais"}
                            disabled={isSuperAdmin || isInactive}
                          >
                            <FiEdit size={16} />
                          </button>
                          {isInactive ? (
                            <button
                              className="action-btn"
                              onClick={() => handleReactivateClick(u)}
                              title={"Reativar Usuário"}
                            >
                              <AtivarUsuarioIcon className="svg-icon ativar-icon" />
                            </button>
                          ) : (
                            <button
                              className="action-btn delete-btn"
                              onClick={() => handleDeleteClick(u)}
                              title={isSuperAdmin ? "Não Inativável" : isInactive ? "Usuário inativo" : "Inativar Usuário"}
                              disabled={isSuperAdmin || isInactive}
                            >
                              <DesativarUsuarioIcon className="svg-icon desativar-icon" />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  });
                })()
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE EDIÇÃO */}
      {userToEdit && (
        <EditUserModal
          user={userToEdit}
          onClose={() => setUserToEdit(null)}
          onUpdateSuccess={() => { if (onUserAction) onUserAction(); }}
          onRequestConfirm={handleEditRequestConfirm}
        />
      )}

      {/* MODAL DE CONFIRMAÇÃO DE SENHA */}
      <PasswordConfirmModal
          open={passwordModalOpen}
          onClose={() => setPasswordModalOpen(false)}
          onConfirm={handleConfirmPassword}
          loading={passwordModalLoading}
          error={passwordModalError}
          message={passwordModalError || 'Somente usuários com acesso ao gerenciador podem executar esta ação. Por favor, digite sua senha para confirmar.'}
          illustration={(() => {
            if (pendingAction?.type === 'delete') return escudoDesativarIcon;
            if (pendingAction?.type === 'reactivate') return escudoAtivarIcon;
            if (pendingAction?.type === 'edit') return '/images/shield-user.svg';
            return undefined;
          })()}
          title={pendingAction?.type === 'delete' ? 'Inativar usuário' : pendingAction?.type === 'reactivate' ? 'Ativar Usuario' : pendingAction?.type === 'edit' ? 'Editar usuário' : 'Confirme sua senha'}
          primaryLabel={pendingAction?.type === 'delete' ? 'Inativar' : pendingAction?.type === 'reactivate' ? 'Ativar' : 'Confirmar'}
        />
    </div>
  );
};

export default UsersSection;