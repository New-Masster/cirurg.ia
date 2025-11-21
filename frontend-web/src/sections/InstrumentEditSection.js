import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';
import UploadCard from '../components/UploadCard';

const InstrumentEditSection = ({ instrumentId, onBack }) => {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const token = () => localStorage.getItem('userToken');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${API_BASE_URL}/instruments/${instrumentId}/`, { headers: { Authorization: `Bearer ${token()}` } });
        if (!mounted) return;
        setForm(res.data || {});
      } catch (err) {
        console.error('Erro ao carregar instrumento', err.response ? err.response.data : err.message);
        alert('Falha ao carregar instrumento');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    if (instrumentId) load();
    return () => { mounted = false; };
  }, [instrumentId]);

  const handleSave = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const tokenVal = token();
      const fd = new FormData();
      fd.append('name', form.name || '');
      fd.append('types', form.types || '');
      fd.append('resume', form.resume || '');
      fd.append('description', form.description || '');
      fd.append('application', form.application || '');
      fd.append('main_functions', form.main_functions || '');
      fd.append('blade_and_usage', form.blade_and_usage || '');
      fd.append('similars', form.similars || '');
      if (photoFile) fd.append('photo_file', photoFile);
      if (form.photo) fd.append('photo', form.photo);
      await axios.put(`${API_BASE_URL}/instruments/${instrumentId}/`, fd, { headers: { Authorization: `Bearer ${tokenVal}` } });
      alert('Instrumento atualizado com sucesso');
      onBack && onBack();
    } catch (err) {
      console.error('Erro ao atualizar instrumento', err.response ? err.response.data : err.message);
      alert('Erro ao atualizar instrumento: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="dashboard-users-card full-width-card">Carregando instrumento...</div>;
  if (!form) return <div className="dashboard-users-card full-width-card">Instrumento não encontrado.</div>;

  return (
    <div className="quiz-create-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Editar Instrumento</h1>
        <div>
          <button className="btn-secondary" onClick={onBack}>Voltar</button>
        </div>
      </div>

      <div style={{ padding: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label>
            Nome<br/>
            <input value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </label>
          <label>
            Tipos<br/>
            <input value={form.types || ''} onChange={e => setForm(f => ({ ...f, types: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Foto (URL ou arquivo)<br/>
            <div style={{display:'flex', alignItems:'center', gap:12}}>
              <UploadCard id="instrument-photo-input-edit" preview={photoPreview || form.photo} onFileChange={file => { setPhotoFile(file); setPhotoPreview(file ? URL.createObjectURL(file) : null); }} onClear={() => { setPhotoFile(null); setPhotoPreview(null); setForm(f => ({ ...f, photo: '' })); }} size="medium" />
              <div style={{ flex: 1 }}>
                <div style={{ marginTop: 6 }}>
                  <small>ou coloque URL abaixo</small>
                  <input placeholder="URL da foto (opcional)" value={form.photo || ''} onChange={e => setForm(f => ({ ...f, photo: e.target.value }))} />
                </div>
              </div>
            </div>
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Resumo<br/>
            <textarea rows={3} value={form.resume || ''} onChange={e => setForm(f => ({ ...f, resume: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Descrição completa<br/>
            <textarea rows={4} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </label>
          <label>
            Funções principais<br/>
            <input value={form.main_functions || ''} onChange={e => setForm(f => ({ ...f, main_functions: e.target.value }))} />
          </label>
          <label>
            Aplicação<br/>
            <input value={form.application || ''} onChange={e => setForm(f => ({ ...f, application: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Lâmina e Uso<br/>
            <textarea rows={2} value={form.blade_and_usage || ''} onChange={e => setForm(f => ({ ...f, blade_and_usage: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Similares<br/>
            <input value={form.similars || ''} onChange={e => setForm(f => ({ ...f, similars: e.target.value }))} />
          </label>
        </div>

        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button className="btn" onClick={onBack} disabled={saving}>Cancelar</button>
          <button className="btn primary" onClick={handleSave} disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </div>
    </div>
  );
};

export default InstrumentEditSection;
