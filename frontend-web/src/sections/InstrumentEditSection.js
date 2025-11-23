import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';
import './InstrumentCreateSection.css';
import UploadCard from '../components/UploadCard';

const InstrumentEditSection = ({ instrumentId, onBack }) => {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [originalForm, setOriginalForm] = useState(null);

  const token = () => localStorage.getItem('userToken');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${API_BASE_URL}/instruments/${instrumentId}/`, { headers: { Authorization: `Bearer ${token()}` } });
        if (!mounted) return;
        setForm(res.data || {});
        setOriginalForm(res.data || {});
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
    // basic validation similar to create
    const newErrors = {};
    if (!form.name || form.name.trim().length < 3) newErrors.name = 'Informe um nome (mínimo 3 caracteres).';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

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
      if (form.photo && !photoFile) fd.append('photo', form.photo);
      await axios.put(`${API_BASE_URL}/instruments/${instrumentId}/`, fd, { headers: { Authorization: `Bearer ${tokenVal}` } });
      setSuccessMessage('Instrumento atualizado com sucesso');
      setErrors({});
      // update original form to current saved state
      setOriginalForm(form);
      // navigate back like create (small delay so user sees message)
      setTimeout(() => { onBack && onBack(); }, 900);
    } catch (err) {
      console.error('Erro ao atualizar instrumento', err.response ? err.response.data : err.message);
      setErrors({ submit: err.response ? JSON.stringify(err.response.data) : String(err.message) });
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (file) => {
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    if (file) setForm(f => ({ ...f, photo: '' }));
  };

  const handlePhotoUrlChange = (url) => {
    setForm(f => ({ ...f, photo: url }));
    if (url) {
      setPhotoFile(null);
      setPhotoPreview(url);
    } else {
      setPhotoPreview(null);
    }
  };

  const clearForm = () => {
    // reset to the loaded original form
    setForm(originalForm || {});
    setPhotoFile(null);
    setPhotoPreview(originalForm ? originalForm.photo || null : null);
    setErrors({});
    setSuccessMessage('');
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

      <form className="registration-form-quiz instrument-form" onSubmit={e => { e.preventDefault(); handleSave(); }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label>
            Nome<br/>
            <input placeholder="Ex: Pinça de Adson" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} aria-invalid={errors.name ? 'true' : 'false'} />
            {errors.name && <div className="field-error">{errors.name}</div>}
          </label>
          <label>
            Tipos<br/>
            <input value={form.types || ''} onChange={e => setForm(f => ({ ...f, types: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Foto (URL ou arquivo)<br/>
            <div>
              <div style={{ marginTop: 6 }}>
                <small>ou coloque URL abaixo</small>
                <input placeholder="URL da foto (opcional)" value={form.photo || ''} onChange={e => handlePhotoUrlChange(e.target.value)} />
              </div>
              <div style={{ marginTop: 12 }}>
                <UploadCard id="instrument-photo-input-edit" preview={photoPreview || form.photo} onFileChange={file => { handleFileChange(file); }} onClear={() => { setPhotoFile(null); setPhotoPreview(null); setForm(f => ({ ...f, photo: '' })); }} size="medium" />
                {photoPreview && <div style={{ marginTop: 8 }}><small>Pré-visualização ativa. Para remover, clique em limpar acima ou apague a URL.</small></div>}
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
          <label style={{ gridColumn: '1 / -1' }}>
            Funções principais<br/>
            <textarea rows={2} value={form.main_functions || ''} onChange={e => setForm(f => ({ ...f, main_functions: e.target.value }))} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Aplicação<br/>
            <textarea rows={2} value={form.application || ''} onChange={e => setForm(f => ({ ...f, application: e.target.value }))} />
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

export default InstrumentEditSection;
