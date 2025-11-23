import React, { useState } from 'react';
import EditUserModal from '../components/EditUserModal';
import PasswordConfirmModal from '../components/PasswordConfirmModal';
import { FiChevronLeft, FiEdit } from 'react-icons/fi';
import desativarUsuarioIcon from '../assets/icons/desativar_usuario.svg';
import ativarUsuarioIcon from '../assets/icons/ativar_usuario.svg';
import escudoReactivateIcon from '../assets/icons/escudo_ativar_usuario.svg';
import './UsersSection.css';
import { API_BASE_URL } from '../config';
import resolveImageUrl from '../utils/resolveImageUrl';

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

const UserViewSection = ({ user, onBack, onUserAction, currentUserRole = null }) => {
  const [editingUser, setEditingUser] = useState(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordModalLoading, setPasswordModalLoading] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState('');
  const [passwordModalMessage, setPasswordModalMessage] = useState('');
  const [pendingAction, setPendingAction] = useState(null); // { type: 'edit'|'delete', user, payload? }

  const handleDelete = () => {
    const isInactive = (user.is_active === false || user.is_active === 'false');
    const isSuperAdmin = user.role === 'super_admin';
    if (isSuperAdmin || isInactive) {
      alert('Ação negada: usuário não pode ser inativado.');
      return;
    }
    setPendingAction({ type: 'delete', user });
    setPasswordModalError('');
    setPasswordModalOpen(true);
  };

  const handleReactivate = () => {
    const isSuper = currentUserRole === 'super_admin';
    if (!isSuper) {
      alert('Apenas Super Administradores podem reativar usuários.');
      return;
    }
    const isInactive = (user.is_active === false || user.is_active === 'false');
    if (!isInactive) {
      alert('Usuário já está ativo.');
      return;
    }
    setPendingAction({ type: 'reactivate', user });
    setPasswordModalError('');
    setPasswordModalOpen(true);
    setPasswordModalMessage(`Deseja reativar este usuário? ${user.name} (ID: ${user.id}). Após reativação o usuário poderá voltar a acessar o sistema.`);
  };

  // Confirmação de senha generalizada para editar ou deletar
  const handleConfirmPassword = async (password) => {
    setPasswordModalLoading(true);
    setPasswordModalError('');
    try {
      const token = localStorage.getItem('userToken');
      // checa senha
      const chk = await fetch(`${API_BASE_URL}/check-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password })
      });
      if (!chk.ok) throw new Error('Senha incorreta');

      // Executa ação protegida
      if (pendingAction?.type === 'delete') {
        const DEACTIVATE_URL = `${API_BASE_URL}/admin/users/${pendingAction.user.id}/deactivate`;
        const r = await fetch(DEACTIVATE_URL, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
        if (!r.ok) throw new Error('Falha ao inativar');
        setPasswordModalOpen(false);
        if (onUserAction) onUserAction();
        if (onBack) onBack();
        alert(`Usuário ${pendingAction.user.name} (ID: ${pendingAction.user.id}) inativado com sucesso.`);
      } else if (pendingAction?.type === 'edit') {
        const payload = pendingAction.payload || {};
        const UPDATE_URL = `${API_BASE_URL}/admin/users/${pendingAction.user.id}`;
        const r = await fetch(UPDATE_URL, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload)
        });
        if (!r.ok) {
          const txt = await r.text();
          throw new Error(txt || 'Falha ao atualizar usuário');
        }
        const updated = await r.json();
        setPasswordModalOpen(false);
        if (onUserAction) onUserAction();
        alert(`Usuário ${updated.name} atualizado com sucesso!`);
      } else if (pendingAction?.type === 'reactivate') {
        const REACTIVATE_URL = `${API_BASE_URL}/admin/users/${pendingAction.user.id}/reactivate`;
        const rr = await fetch(REACTIVATE_URL, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
        if (!rr.ok) {
          const txt = await rr.text();
          throw new Error(txt || 'Falha ao reativar usuário');
        }
        setPasswordModalOpen(false);
        if (onUserAction) onUserAction();
        if (onBack) onBack();
        alert(`Usuário ${pendingAction.user.name} reativado com sucesso.`);
      }
      setPendingAction(null);
    } catch (err) {
      setPasswordModalError(err.message || 'Erro ao executar ação');
    } finally {
      setPasswordModalLoading(false);
    }
  };

  const isSuperAdmin = user.role === 'super_admin';
  const isInactive = (user.is_active === false || user.is_active === 'false');

  // Formata tempo ativo (ms) para hh:mm:ss
  const formatMsToHMS = (ms) => {
    if (!ms && ms !== 0) return '—';
    const totalSec = Math.floor(Number(ms) / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  const stats = user.statistics || {};
  const timeActive = formatMsToHMS(stats.time_active_ms);
  const questionsAnswered = stats.questions_answered ?? '—';
  const cumulativePoints = stats.cumulative_points ?? '—';
  const quizzesAnswered = stats.quizzes_answered ?? '—';
  const trialsAnswered = stats.trials_answered ?? '—';

  return (
    <div className="users-content-wrapper">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <button className="back-button" onClick={onBack}><FiChevronLeft /> Voltar</button>
        <div />
      </div>

      <h1 className="section-title">Informações de Perfil</h1>

      <div className="user-view-card">
        <div className="user-view-header">
          <img src={resolveImageUrl(user.avatar) || '/logo192.png'} alt="avatar" className="user-view-avatar" />
          <div>
            <div style={{display:'flex', alignItems:'center'}}>
              <div className="user-view-name">{user.name} {isInactive && <span style={{color:'red', marginLeft:8}}>[INATIVO]</span>}</div>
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
            <div className="user-view-label">Tipo de acesso</div>
            <div className="user-view-value">{translateRole(user.role)}</div>
          </div>
          {user.created_by && (
            <div className="user-view-row">
              <div className="user-view-label">Cadastrado por</div>
              <div className="user-view-value">{user.created_by}</div>
            </div>
          )}

          {/* Estatísticas do usuário (provenientes de user.statistics) */}
          <div className="user-view-row">
            <div className="user-view-label">Tempo ativo</div>
            <div className="user-view-value">{timeActive}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Perguntas respondidas</div>
            <div className="user-view-value">{questionsAnswered}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Pontos acumulados</div>
            <div className="user-view-value">{cumulativePoints}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Quizzes respondidos</div>
            <div className="user-view-value">{quizzesAnswered}</div>
          </div>
          <div className="user-view-row">
            <div className="user-view-label">Trilhas respondidas</div>
            <div className="user-view-value">{trialsAnswered}</div>
          </div>
        </div>

        <div className="user-view-actions">
          <button className="btn-primary" onClick={() => setEditingUser(user)} disabled={isSuperAdmin || isInactive} title={isSuperAdmin ? 'Não editável' : isInactive ? 'Usuário inativo' : 'Editar Informação'}>
            <FiEdit /> Editar Informação
          </button>
          {isInactive ? (
            <button className="btn-primary" onClick={handleReactivate} title={currentUserRole === 'super_admin' ? 'Reativar usuário' : 'Apenas Super Admin'} disabled={currentUserRole !== 'super_admin'}>
              <img src={ativarUsuarioIcon} alt="Reativar" style={{width:16, height:16, verticalAlign:'middle', marginRight:8}}/> Reativar usuário
            </button>
          ) : (
            <button className="btn-danger" onClick={handleDelete} disabled={isSuperAdmin || isInactive} title={isSuperAdmin ? 'Não inativável' : isInactive ? 'Usuário inativo' : 'Inativar usuário'}>
              <img src={desativarUsuarioIcon} alt="Inativar" style={{width:16, height:16, verticalAlign:'middle', marginRight:8}}/> Inativar usuário
            </button>
          )}
        </div>
      </div>

      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onUpdateSuccess={() => { if (onUserAction) onUserAction(); setEditingUser(null); }}
          onRequestConfirm={(payload) => {
            // Abre o modal de senha com intenção de edição
            setPendingAction({ type: 'edit', user: editingUser, payload });
            setPasswordModalError('');
            setPasswordModalOpen(true);
            setEditingUser(null);
          }}
        />
      )}

      <PasswordConfirmModal
        open={passwordModalOpen}
        onClose={() => { setPasswordModalOpen(false); setPendingAction(null); }}
        onConfirm={handleConfirmPassword}
        loading={passwordModalLoading}
        error={passwordModalError}
        message={passwordModalError || (pendingAction?.type === 'delete' ? `Deseja inativar este usuário? ${pendingAction.user.name} (ID: ${pendingAction.user.id}). Após inativação o usuário não poderá acessar o sistema nem editar seu perfil.` : pendingAction?.type === 'reactivate' ? `Deseja reativar este usuário? ${pendingAction.user.name} (ID: ${pendingAction.user.id}).` : 'Confirme sua senha para aplicar as alterações no usuário.')}
        illustration={pendingAction?.type === 'delete' ? '/images/shield-alert.svg' : pendingAction?.type === 'reactivate' ? escudoReactivateIcon : '/images/shield-user.svg'}
        title={pendingAction?.type === 'delete' ? 'Inativar usuário' : pendingAction?.type === 'edit' ? 'Editar usuário' : pendingAction?.type === 'reactivate' ? 'Reativar usuário' : 'Confirme sua senha'}
        primaryLabel={pendingAction?.type === 'delete' ? 'Inativar' : pendingAction?.type === 'reactivate' ? 'Reativar' : 'Confirmar'}
      />
    </div>
  );
};

export default UserViewSection;
