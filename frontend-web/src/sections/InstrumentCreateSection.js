import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';
import './InstrumentCreateSection.css';
import UploadCard from '../components/UploadCard';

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

const InstrumentCreateSection = ({ onBack }) => {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  const token = () => localStorage.getItem('userToken');

  const handleSave = async () => {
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
      await axios.post(`${API_BASE_URL}/instruments/`, fd, { headers: { Authorization: `Bearer ${tokenVal}` } });
      alert('Instrumento criado com sucesso');
      onBack && onBack();
    } catch (err) {
      console.error('Erro ao criar instrumento', err.response ? err.response.data : err.message);
      alert('Erro ao criar instrumento: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="quiz-create-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Criar Instrumento</h1>
        <div>
          <button className="btn-secondary" onClick={onBack}>Voltar</button>
        </div>
      </div>

  <form className="registration-form-quiz instrument-form" onSubmit={e => { e.preventDefault(); handleSave(); }}>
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
            Foto (URL ou arquivo)<br/>
            <div style={{display:'flex', alignItems:'center', gap:12}}>
              <UploadCard id="instrument-photo-input-create" preview={photoPreview || form.photo} onFileChange={file => { setPhotoFile(file); setPhotoPreview(file ? URL.createObjectURL(file) : null); }} onClear={() => { setPhotoFile(null); setPhotoPreview(null); setForm(f => ({ ...f, photo: '' })); }} size="medium" />
              <div style={{ flex: 1 }}>
                <div style={{ marginTop: 6 }}>
                  <small>ou coloque URL abaixo</small>
                  <input placeholder="URL da foto (opcional)" value={form.photo} onChange={e => setForm(f => ({ ...f, photo: e.target.value }))} />
                </div>
              </div>
            </div>
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Resumo<br/>
            <textarea rows={3} value={form.resume} onChange={e => setForm(f => ({ ...f, resume: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Descrição completa<br/>
            <textarea rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Funções principais<br/>
            <textarea rows={2} value={form.main_functions} onChange={e => setForm(f => ({ ...f, main_functions: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Aplicação<br/>
            <textarea rows={2} value={form.application} onChange={e => setForm(f => ({ ...f, application: e.target.value }))} />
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
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onBack} disabled={saving}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
};

export default InstrumentCreateSection;
