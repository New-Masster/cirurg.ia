import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { FiBell } from 'react-icons/fi';
import { API_BASE_URL } from '../config';

const NotificationsDropdown = ({ onRefresh }) => {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef();

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) fetchNotes();
  }, [open]);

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
      if (typeof onRefresh === 'function') onRefresh();
    }
  };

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
      const res = await axios.post(`${API_BASE_URL}/notifications/${id}/complete`, {}, { headers: { Authorization: `Bearer ${token}` } });
      // Atualiza lista
      fetchNotes();
    } catch (err) {
      console.error('Erro ao concluir notificação:', err.response ? err.response.data : err.message);
      alert('Falha ao concluir notificação.');
    }
  };

  return (
    <div ref={ref} style={{position: 'relative', display: 'inline-block'}}>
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
    </div>
  );
};

export default NotificationsDropdown;
