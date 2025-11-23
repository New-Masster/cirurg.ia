import React, { useEffect, useState, useCallback } from 'react';
import { FiEdit, FiTrash2, FiEye } from 'react-icons/fi';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';

const emptyForm = {
  name: '',
  photo: '',
  resume: '',
  description: '',
  main_functions: '',
  application: '',
  types: '',
  blade_and_usage: '',
  similars: '',
};

const InstrumentsSection = ({ onBack, onCreate, onEdit }) => {
  const [instruments, setInstruments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detailsInstrument, setDetailsInstrument] = useState(null);
  const [detailsClosing, setDetailsClosing] = useState(false);

  const token = () => localStorage.getItem('userToken');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_BASE_URL}/instruments/`, { headers: { Authorization: `Bearer ${token()}` } });
      setInstruments(res.data || []);
    } catch (err) {
      console.error('Erro ao carregar instrumentos', err.response ? err.response.data : err.message);
      setError('Falha ao carregar instrumentos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    if (onCreate) return onCreate();
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (inst) => {
    if (onEdit) return onEdit(inst);
    setEditing(inst);
    setForm({
      name: inst.name || '',
      photo: inst.photo || '',
      resume: inst.resume || inst.description || '',
      description: inst.description || '',
      main_functions: inst.main_functions || '',
      application: inst.application || '',
      types: inst.types || '',
      blade_and_usage: inst.blade_and_usage || '',
      similars: inst.similars || '',
    });
    setShowModal(true);
  };

  const openDetails = (inst) => {
    setDetailsClosing(false);
    setDetailsInstrument(inst);
  };

  const closeDetails = () => {
    // trigger exit animation then clear
    setDetailsClosing(true);
    setTimeout(() => setDetailsInstrument(null), 240);
  };

  const handleDelete = async (inst) => {
    if (!window.confirm(`Confirma exclusão do instrumento "${inst.name}" ?`)) return;
    try {
      await axios.delete(`${API_BASE_URL}/instruments/${inst.id}/`, { headers: { Authorization: `Bearer ${token()}` } });
      await load();
    } catch (err) {
      alert('Falha ao excluir: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name || '');
      fd.append('types', form.types || '');
      fd.append('resume', form.resume || '');
      fd.append('description', form.description || '');
      fd.append('application', form.application || '');
      fd.append('main_functions', form.main_functions || '');
      fd.append('blade_and_usage', form.blade_and_usage || '');
      fd.append('similars', form.similars || '');
      // include photo field if provided as URL/path
      if (form.photo) fd.append('photo', form.photo);

      if (editing) {
        await axios.put(`${API_BASE_URL}/instruments/${editing.id}/`, fd, { headers: { Authorization: `Bearer ${token()}` } });
      } else {
        await axios.post(`${API_BASE_URL}/instruments/`, fd, { headers: { Authorization: `Bearer ${token()}` } });
      }
      setShowModal(false);
      await load();
    } catch (err) {
      console.error('Erro ao salvar instrumento', err.response ? err.response.data : err.message);
      alert('Erro ao salvar: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="quizzes-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Criação e Edição de Instrumentos</h1>
        <div>
          {onBack && <button className="btn-secondary" onClick={onBack}>Voltar</button>}
          <button className="btn-primary" style={{ marginLeft: 8 }} onClick={openCreate}>Novo Instrumento</button>
        </div>
      </div>

      <div className="quizzes-list">
        {loading && <div>Carregando instrumentos...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && instruments.length === 0 && (
          <div>Nenhum instrumento cadastrado.</div>
        )}
        {!loading && !error && instruments.length > 0 && (
          <div className="instruments-grid">
            {instruments.map(inst => (
              <div key={inst.id} className="instrument-card" role="button" tabIndex={0} onClick={() => openDetails(inst)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') openDetails(inst); }}>
                <div className="instrument-image" style={{ cursor: 'pointer' }}>
                  {inst.photo ? (
                    <img src={inst.photo} alt={inst.name || 'foto'} style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 8 }} />
                  ) : (
                    <div style={{ width: '100%', height: 110, background: '#f1f5f9', borderRadius: 8 }} />
                  )}
                </div>
                <div className="instrument-body">
                  <div className="instrument-name">{inst.name || '—'}</div>
                  <div className="instrument-resume">{inst.resume || inst.description || '—'}</div>
                  <div className="instrument-meta">{inst.types || '—'}</div>
                </div>
                <div className="instrument-actions" onClick={e => e.stopPropagation()}>
                  <button className="btn-icon" title="Ver detalhes" onClick={() => openDetails(inst)}>
                    <FiEye size={16} />
                  </button>
                  <button className="btn-icon" title="Editar" onClick={() => openEdit(inst)} style={{ marginLeft: 8 }}>
                    <FiEdit size={16} />
                  </button>
                  <button className="btn-icon btn-delete" title="Excluir" onClick={() => handleDelete(inst)} style={{ marginLeft: 8 }}>
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>{editing ? 'Editar Instrumento' : 'Novo Instrumento'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label>
                Nome<br/>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </label>
              <label>
                Tipos<br/>
                <input value={form.types} onChange={e => setForm(f => ({ ...f, types: e.target.value }))} />
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                Foto (URL ou path)<br/>
                <input value={form.photo} onChange={e => setForm(f => ({ ...f, photo: e.target.value }))} />
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                Resumo<br/>
                <textarea rows={3} value={form.resume} onChange={e => setForm(f => ({ ...f, resume: e.target.value }))} />
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                Descrição completa<br/>
                <textarea rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </label>
              <label>
                Funções principais<br/>
                <input value={form.main_functions} onChange={e => setForm(f => ({ ...f, main_functions: e.target.value }))} />
              </label>
              <label>
                Aplicação<br/>
                <input value={form.application} onChange={e => setForm(f => ({ ...f, application: e.target.value }))} />
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                Lâmina e Uso<br/>
                <textarea rows={2} value={form.blade_and_usage} onChange={e => setForm(f => ({ ...f, blade_and_usage: e.target.value }))} />
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                Similares<br/>
                <input value={form.similars} onChange={e => setForm(f => ({ ...f, similars: e.target.value }))} />
              </label>
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn" onClick={() => setShowModal(false)} disabled={saving}>Cancelar</button>
              <button className="btn primary" onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
            </div>
          </div>
        </div>
      )}

      {detailsInstrument && (
        <div className={`modal-overlay ${detailsClosing ? 'exit' : 'enter'}`} onClick={closeDetails}>
          <div className={`modal-card ${detailsClosing ? 'exit' : 'enter'}`} style={{ maxHeight: '80vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{ flex: '0 0 320px' }}>
                {detailsInstrument.photo ? (
                  <img src={detailsInstrument.photo} alt={detailsInstrument.name} style={{ width: 320, height: 220, objectFit: 'cover', borderRadius: 8 }} />
                ) : (
                  <div style={{ width: 320, height: 220, background: '#f1f5f9', borderRadius: 8 }} />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ marginTop: 0 }}>{detailsInstrument.name}</h3>
                <p style={{ color: '#444' }}>{detailsInstrument.resume || detailsInstrument.description}</p>
                <div style={{ marginTop: 8 }}>
                  <strong>Tipos:</strong> {detailsInstrument.types || '—'}
                </div>
                <div style={{ marginTop: 8 }}>
                  <strong>Aplicação:</strong>
                  <div style={{ color: '#333' }}>{detailsInstrument.application || '—'}</div>
                </div>
                <div style={{ marginTop: 8 }}>
                  <strong>Funções principais:</strong>
                  <div style={{ color: '#333' }}>{detailsInstrument.main_functions || '—'}</div>
                </div>
                <div style={{ marginTop: 8 }}>
                  <strong>Lâmina e uso:</strong>
                  <div style={{ color: '#333' }}>{detailsInstrument.blade_and_usage || '—'}</div>
                </div>
                <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button className="btn" onClick={closeDetails}>Fechar</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstrumentsSection;
