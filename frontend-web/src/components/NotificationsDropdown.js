import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { FiBell, FiMail } from 'react-icons/fi';
import { API_BASE_URL } from '../config';
import Modal from './Modal';

const NotificationsDropdown = ({ onRefresh }) => {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef();
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [acceptNote, setAcceptNote] = useState(null);
  const [acceptRole, setAcceptRole] = useState('estudante');
  const [acceptMatricula, setAcceptMatricula] = useState('');
  const [acceptName, setAcceptName] = useState('');
  const [acceptEmail, setAcceptEmail] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/notifications/`, { headers: { Authorization: `Bearer ${token}` } });
      setNotes(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar notificações:', err.response ? err.response.data : err.message);
      setNotes([]);
    } finally {
      setLoading(false);
      if (typeof onRefresh === 'function') onRefresh();
    }
  }, [onRefresh]);

  useEffect(() => {
    if (open) fetchNotes();
  }, [open, fetchNotes]);

  useEffect(() => {
    // fetch current user role once
    (async () => {
      try {
        const token = localStorage.getItem('userToken');
        if (!token) return;
        const res = await axios.get(`${API_BASE_URL}/users/me/`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.data && res.data.role === 'super_admin') setIsSuperAdmin(true);
      } catch (e) { /* ignore */ }
    })();
  }, []);

  

  const markRead = async (id) => {
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/notifications/${id}/mark-read`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotes();
    } catch (err) {
      console.error('Erro ao marcar como lida:', err.response ? err.response.data : err.message);
    }
  };

  const completeNote = async (id) => {
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/notifications/${id}/complete`, {}, { headers: { Authorization: `Bearer ${token}` } });
      // Atualiza lista
      fetchNotes();
    } catch (err) {
      console.error('Erro ao concluir notificação:', err.response ? err.response.data : err.message);
      alert('Falha ao concluir notificação.');
    }
  };

  const openAcceptModal = (note) => {
    let defaultRole = 'estudante';
    let defaultMatricula = '';
    let defaultName = '';
    let defaultEmail = '';
    try {
      if (note && note.payload) {
        defaultName = note.payload.name || '';
        defaultEmail = note.payload.email || note.related_email || '';
        defaultMatricula = note.payload.matricula || '';
        defaultRole = note.payload.requested_role || note.payload.role || 'estudante';
      }
    } catch (e) {}
    setAcceptNote(note);
    setAcceptRole(defaultRole || 'estudante');
    setAcceptMatricula(defaultMatricula || '');
    setAcceptName(defaultName || '');
    setAcceptEmail(defaultEmail || (note && note.related_email) || '');
    setAcceptModalOpen(true);
  };

  const accept = async (id, role, matricula) => {
    try {
      const token = localStorage.getItem('userToken');
      const payload = {};
      if (role) payload.role = role;
      if (matricula) payload.matricula = matricula;
      const res = await axios.post(`${API_BASE_URL}/notifications/${id}/accept`, payload, { headers: { Authorization: `Bearer ${token}` } });
      // Atualiza lista
      fetchNotes();
      if (res.data && res.data.temp_password) {
        alert(`Ação concluída. Senha temporária: ${res.data.temp_password}\n\nPor favor, entre em contato com o usuário (${res.data.email}) usando o e-mail do sistema para informá-lo que a senha foi redefinida e comunique a senha temporária.`);
      } else {
        alert('Ação concluída. Por favor, entre em contato com o usuário para informar o status.');
      }
    } catch (err) {
      console.error('Erro ao aceitar notificação:', err.response ? err.response.data : err.message);
      alert('Falha ao aceitar notificação.');
    } finally {
      setAcceptModalOpen(false);
      setAcceptNote(null);
      setAcceptRole('estudante');
      setAcceptMatricula('');
    }
  };

  return (
    <div ref={ref} style={{position: 'relative', display: 'inline-block'}}>
      <a
        className="user-settings-btn"
        href="https://mail.google.com/mail/u/0/#inbox"
        target="_blank"
        rel="noopener noreferrer"
        title="Abrir Gmail"
        style={{marginRight:8, display:'inline-flex', alignItems:'center', textDecoration:'none'}}
      >
        <FiMail size={18} />
      </a>
      <button className="user-settings-btn" onClick={() => setOpen(!open)} title="Notificações">
        <FiBell size={18} />
      </button>
      {open && (
        <div style={{position:'absolute', right:0, top:36, width:320, background:'#fff', boxShadow:'0 6px 18px rgba(0,0,0,0.12)', borderRadius:6, zIndex:40}}>
          <div style={{padding:12, borderBottom:'1px solid #eee', fontWeight:600}}>Notificações</div>
          <div style={{maxHeight:260, overflowY:'auto'}}>
            {loading ? (
              <div style={{padding:12}}>Carregando...</div>
            ) : notes.length === 0 ? (
              <div style={{padding:12}}>Nenhuma notificação.</div>
            ) : (
              notes.map(n => (
                <div key={n.id} style={{padding:12, borderBottom:'1px solid #f3f4f6'}}>
                  <div style={{fontSize:13, color:'#111'}}>{n.message}</div>
                  {n.related_email && <div style={{fontSize:12, color:'#6b7280', marginTop:6}}>Relacionado: {n.related_email}</div>}
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8}}>
                    <div style={{fontSize:12, color:'#6b7280'}}>{n.created_at ? new Date(n.created_at).toLocaleString() : ''}</div>
                    <div>
                      {(!n.status || n.status === 'open') ? (
                        <>
                  <button className="btn-secondary" onClick={() => markRead(n.id)} style={{marginRight:8}}>Marcar como lida</button>
                  <button className="btn-primary" onClick={() => openAcceptModal(n)} style={{marginRight:8}}>Aceitar</button>
                  <button className="btn-primary" onClick={() => completeNote(n.id)}>Concluído</button>
                        </>
                      ) : (
                        <div style={{fontSize:12, color:'#10b981'}}>Feito por: {n.completed_by}</div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {/* Modal para o admin escolher role/matrícula antes de aceitar (dropdown) */}
      <Modal isOpen={acceptModalOpen} onClose={() => setAcceptModalOpen(false)} title="Aceitar Solicitação">
        {acceptNote && (
          <div>
            <p style={{fontWeight:600}}>{acceptNote.message}</p>
            <div style={{marginTop:8}}>
              <label style={{display:'block', marginBottom:6}}>Nome do solicitante:</label>
              <input type="text" value={acceptName} readOnly style={{width:'100%', padding:8, background:'#f8fafc'}} />
            </div>
            <div style={{marginTop:8}}>
              <label style={{display:'block', marginBottom:6}}>Email do solicitante:</label>
              <input type="text" value={acceptEmail} readOnly style={{width:'100%', padding:8, background:'#f8fafc'}} />
            </div>
            <div style={{marginTop:12}}>
              <label style={{display:'block', marginBottom:6}}>Matrícula (opcional):</label>
              <input type="text" value={acceptMatricula} onChange={e => setAcceptMatricula(e.target.value)} style={{width:'100%', padding:8}} />
            </div>
            <div style={{marginTop:12}}>
              <label style={{display:'block', marginBottom:6}}>Tipo de acesso a atribuir:</label>
              <select value={acceptRole} onChange={e => setAcceptRole(e.target.value)} style={{width:'100%', padding:8}}>
                <option value="estudante">Estudante</option>
                <option value="prof_saude">Prof. da Saúde</option>
                <option value="estagiario">Estagiário</option>
                {isSuperAdmin && <option value="super_admin">Super Administrador</option>}
              </select>
            </div>
            <div style={{display:'flex', gap:8, marginTop:16}}>
              <button className="btn-secondary" onClick={() => setAcceptModalOpen(false)}>Cancelar</button>
              <button className="btn-primary" onClick={() => accept(acceptNote.id, acceptRole, acceptMatricula)}>Confirmar e Aceitar</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default NotificationsDropdown;
