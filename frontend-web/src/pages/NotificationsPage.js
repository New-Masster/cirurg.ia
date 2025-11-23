import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import Modal from '../components/Modal';

const NotificationsPage = ({ onBack }) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [acceptNote, setAcceptNote] = useState(null);
  const [acceptRole, setAcceptRole] = useState('estudante');
  const [acceptMatricula, setAcceptMatricula] = useState('');
  const [acceptName, setAcceptName] = useState('');
  const [acceptEmail, setAcceptEmail] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    fetchNotes();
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

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/notifications/`, { headers: { Authorization: `Bearer ${token}` } });
      // API now returns structured payload as `payload` when available
      setNotes(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar notificações:', err.response ? err.response.data : err.message);
      setNotes([]);
    } finally {
      setLoading(false);
    }
  };

  const complete = async (id) => {
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/notifications/${id}/complete`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchNotes();
    } catch (err) {
      console.error('Erro ao concluir:', err.response ? err.response.data : err.message);
      alert('Falha ao concluir solicitação.');
    }
  };

  const openAcceptModal = (note) => {
    // Prefer payload if available (stored as structured JSON by backend)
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
    } catch (e) { /* ignore */ }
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
      if (res.data && res.data.temp_password) {
        alert(`Ação concluída. Senha temporária: ${res.data.temp_password}\n\nPor favor, entre em contato com o usuário (${res.data.email}) usando o e-mail do sistema para informá-lo que a senha foi redefinida e comunique a senha temporária.`);
      } else {
        alert('Ação concluída. Por favor, entre em contato com o usuário para informar o status.');
      }
      fetchNotes();
    } catch (err) {
      console.error('Erro ao aceitar:', err.response ? err.response.data : err.message);
      alert('Falha ao processar solicitação.');
    } finally {
      setAcceptModalOpen(false);
      setAcceptNote(null);
      setAcceptRole('estudante');
      setAcceptMatricula('');
    }
  };

  return (
    <div className="notifications-page">
      <div className="section-content-wrapper" style={{ paddingLeft: 0 }}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
          <h1 className="section-title">Aprovações Pendentes</h1>
          <button className="btn-secondary" onClick={onBack}>Voltar</button>
        </div>

        {loading ? (
          <div>Carregando...</div>
        ) : notes.length === 0 ? (
          <div style={{padding:24, background:'#fff', borderRadius:8}}>Não existem notificações no momento.</div>
        ) : (
          <div style={{display:'grid', gap:12}}>
            {notes.map(n => (
              <div key={n.id} style={{background:'#fff', padding:14, borderRadius:8, boxShadow:'0 4px 12px rgba(0,0,0,0.04)'}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:600}}>{n.message}</div>
                    {n.related_email && <div style={{color:'#6b7280', fontSize:13}}>Relacionado: {n.related_email}</div>}
                    <div style={{color:'#9ca3af', fontSize:12}}>{n.created_at ? new Date(n.created_at).toLocaleString() : ''}</div>
                  </div>
                  <div>
                    {(!n.status || n.status === 'open') ? (
                      <div style={{display:'flex', gap:8}}>
                        <button className="btn-secondary" onClick={() => complete(n.id)}>Concluir</button>
                        <button className="btn-primary" onClick={() => openAcceptModal(n)}>Aceitar</button>
                      </div>
                    ) : (
                      <div style={{color:'#10b981'}}>Feito por: {n.completed_by}</div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal para o admin escolher role/matrícula antes de aceitar */}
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
    </div>
  );
};

export default NotificationsPage;
