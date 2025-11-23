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
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');

  // no character limits requested — keep simple validation

  const token = () => localStorage.getItem('userToken');

  const handleSave = async () => {
    // client-side validation
  const newErrors = {};
  if (!form.name || form.name.trim().length < 3) newErrors.name = 'Informe um nome (mínimo 3 caracteres).';
  setErrors(newErrors);
  if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSuccessMessage('');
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
      if (form.photo && !photoFile) fd.append('photo', form.photo);
      const res = await axios.post(`${API_BASE_URL}/instruments/`, fd, { headers: { Authorization: `Bearer ${tokenVal}` } });
      setSuccessMessage('Instrumento criado com sucesso');
      // reset form so user can create another
      setForm(emptyForm);
      setPhotoFile(null);
      setPhotoPreview(null);
      setErrors({});
      // optionally navigate back after a short delay
      setTimeout(() => {
        onBack && onBack();
      }, 900);
      return res;
    } catch (err) {
      console.error('Erro ao criar instrumento', err.response ? err.response.data : err.message);
      setErrors({ submit: err.response ? JSON.stringify(err.response.data) : String(err.message) });
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (file) => {
    // When a file is chosen, clear any URL in form.photo
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    if (file) setForm(f => ({ ...f, photo: '' }));
  };

  const handlePhotoUrlChange = (url) => {
    // typing a URL should clear any chosen file
    setForm(f => ({ ...f, photo: url }));
    if (url) {
      setPhotoFile(null);
      setPhotoPreview(url);
    } else {
      setPhotoPreview(null);
    }
  };

  const clearForm = () => {
    setForm(emptyForm);
    setPhotoFile(null);
    setPhotoPreview(null);
    setErrors({});
    setSuccessMessage('');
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
            <input placeholder="Ex: Pinça de Adson" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} aria-invalid={errors.name ? 'true' : 'false'} />
            {errors.name && <div className="field-error">{errors.name}</div>}
          </label>
          <label>
            Tipos<br/>
            <input value={form.types} onChange={e => setForm(f => ({ ...f, types: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Foto (URL ou arquivo)<br/>
            <div>
              <div style={{ marginTop: 6 }}>
                <small>ou coloque URL abaixo</small>
                <input placeholder="URL da foto (opcional)" value={form.photo} onChange={e => handlePhotoUrlChange(e.target.value)} />
              </div>
              <div style={{ marginTop: 12 }}>
                <UploadCard id="instrument-photo-input-create" preview={photoPreview || form.photo} onFileChange={file => { handleFileChange(file); }} onClear={() => { setPhotoFile(null); setPhotoPreview(null); setForm(f => ({ ...f, photo: '' })); }} size="medium" />
                {photoPreview && <div style={{ marginTop: 8 }}><small>Pré-visualização ativa. Para remover, clique em limpar acima ou apague a URL.</small></div>}
              </div>
            </div>
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Resumo<br/>
            <textarea rows={3} placeholder="Breve resumo (visível em listagens)" value={form.resume} onChange={e => setForm(f => ({ ...f, resume: e.target.value }))} />
            {errors.resume && <div className="field-error">{errors.resume}</div>}
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Descrição completa<br/>
            <textarea rows={4} placeholder="Descrição detalhada do instrumento, usos e observações" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            {errors.description && <div className="field-error">{errors.description}</div>}
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Funções principais<br/>
            <textarea rows={2} placeholder="Principais funções do instrumento" value={form.main_functions} onChange={e => setForm(f => ({ ...f, main_functions: e.target.value }))} />
            {errors.main_functions && <div className="field-error">{errors.main_functions}</div>}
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
        {/* feedback messages */}
        {successMessage && <div className="form-success" style={{ margin: '8px 0', color: 'green' }}>{successMessage}</div>}
        {errors.submit && <div className="field-error" style={{ margin: '8px 0' }}>{errors.submit}</div>}
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onBack} disabled={saving}>Voltar</button>
          <button type="button" className="btn-secondary" onClick={clearForm} disabled={saving}>Limpar</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  );
};

export default InstrumentCreateSection;
