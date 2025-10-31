import React, { useState } from 'react';
import EditUserModal from '../components/EditUserModal';
import PasswordConfirmModal from '../components/PasswordConfirmModal';
import { FiChevronLeft, FiEdit, FiTrash2 } from 'react-icons/fi';
import './UsersSection.css';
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

const UserViewSection = ({ user, onBack, onUserAction }) => {
  const [editingUser, setEditingUser] = useState(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordModalLoading, setPasswordModalLoading] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState('');

  const handleDelete = () => {
    setPasswordModalError('');
    setPasswordModalOpen(true);
  };

  const handleConfirmDelete = async (password) => {
    setPasswordModalLoading(true);
    setPasswordModalError('');
    try {
      const token = localStorage.getItem('userToken');
      // checa senha
  await fetch(`${API_BASE_URL}/check-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password })
      }).then(r => {
        if (!r.ok) throw new Error('Senha incorreta');
      });

      // depois de checar, chama o delete
  const DELETE_URL = `${API_BASE_URL}/admin/users/${user.id}`;
      await fetch(DELETE_URL, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).then(r => {
        if (!r.ok) throw new Error('Falha ao excluir');
      });

      setPasswordModalOpen(false);
      if (onUserAction) onUserAction();
      if (onBack) onBack();
    } catch (err) {
      setPasswordModalError(err.message || 'Erro ao excluir');
    } finally {
      setPasswordModalLoading(false);
    }
  };

  return (
    <div className="users-content-wrapper">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <button className="back-button" onClick={onBack}><FiChevronLeft /> Voltar</button>
        <div />
      </div>

      <h1 className="section-title">Informações de Perfil</h1>

      <div className="user-view-card">
        <div className="user-view-header">
          <img src={user.avatar || '/logo192.png'} alt="avatar" className="user-view-avatar" />
          <div>
            <div style={{display:'flex', alignItems:'center'}}>
              <div className="user-view-name">{user.name}</div>
              <div className="user-view-role-badge">{translateRole(user.role)}</div>
            </div>
            <div style={{color:'#6b7b86', marginTop:6}}>{user.email}</div>
          </div>
        </div>

        <div className="user-view-grid">
          <div className="user-view-row">
            <div className="user-view-label">Nome completo</div>
            <div className="user-view-value">{user.name}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Email</div>
            <div className="user-view-value">{user.email}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Nível do Usuário</div>
            <div className="user-view-value">{translateRole(user.role)}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Outra Informação</div>
            <div className="user-view-value">—</div>
          </div>
          {user.created_by && (
            <div className="user-view-row">
              <div className="user-view-label">Cadastrado por</div>
              <div className="user-view-value">{user.created_by}</div>
            </div>
          )}
        </div>

        <div className="user-view-actions">
          <button className="btn-primary" onClick={() => setEditingUser(user)}><FiEdit /> Editar Informação</button>
          <button className="btn-danger" onClick={handleDelete}><FiTrash2 /> Deletar usuário</button>
        </div>
      </div>

      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onUpdateSuccess={() => { if (onUserAction) onUserAction(); setEditingUser(null); }}
          onRequestConfirm={(payload) => {
            // abre o password modal para confirmar before applying (we'll reuse the existing confirm modal)
            setEditingUser(null);
            setPasswordModalError('');
            setPasswordModalOpen(true);
          }}
        />
      )}

      <PasswordConfirmModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        onConfirm={handleConfirmDelete}
        loading={passwordModalLoading}
        error={passwordModalError}
        message={`Somente usuários com acesso ao gerenciador podem executar esta ação. Por favor, digite sua senha para confirmar.`}
        illustration={'/images/delete-illustration.png'}
        title={'Deletar usuário'}
        primaryLabel={'Deletar'}
      />
    </div>
  );
};

export default UserViewSection;
