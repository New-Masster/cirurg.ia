import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const NotificationsPage = ({ onBack }) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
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

  const accept = async (id) => {
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.post(`${API_BASE_URL}/notifications/${id}/accept`, {}, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data && res.data.temp_password) {
        alert(`Ação concluída. Senha temporária: ${res.data.temp_password}`);
      } else {
        alert('Ação concluída.');
      }
      fetchNotes();
    } catch (err) {
      console.error('Erro ao aceitar:', err.response ? err.response.data : err.message);
      alert('Falha ao processar solicitação.');
    }
  };

  return (
    <div className="notifications-page">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <h1>Solicitações</h1>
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
                      <button className="btn-primary" onClick={() => accept(n.id)}>Aceitar</button>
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
    </div>
  );
};

export default NotificationsPage;
