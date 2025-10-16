import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './UsersSection.css';

  const UserSettingsSection = ({ onBack, onAvatarUpdated }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [form, setForm] = useState({ name: '', old_password: '', new_password: '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/users/me/`, { headers: { Authorization: `Bearer ${token}` } });
        setForm(prev => ({ ...prev, name: res.data.name || '' }));
        // tenta buscar a URL do avatar atual e ajustar preview
        try {
          const av = await axios.get(`${API_BASE_URL}/users/me/avatar`, { headers: { Authorization: `Bearer ${token}` } });
          if (av.data && av.data.avatar_url) {
            const url = av.data.avatar_url.startsWith('http') ? av.data.avatar_url : `${API_BASE_URL}${av.data.avatar_url}`;
            setAvatarPreview(url);
          }
        } catch (err) {
          // sem avatar — ignora
        }
      } catch (err) {
        setError('Falha ao carregar dados do usuário.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError(null);
    setSuccess(null);
  };

  const handleAvatarSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setError(null); setSuccess(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    const token = localStorage.getItem('userToken');
    try {
      // 0) If avatar selected -> get presigned URL and upload
      if (avatarFile) {
        // multipart upload directly to backend
        const fd = new FormData();
        fd.append('file', avatarFile);
        const upRes = await axios.post(`${API_BASE_URL}/users/me/avatar-upload`, fd, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } });
        // backend returns avatar_url (relative path); build absolute preview
        const returned = upRes.data && upRes.data.avatar_url;
        if (returned) setAvatarPreview(returned.startsWith('http') ? returned : `${API_BASE_URL}${returned}`);
      }

      // 1) If name changed -> call PATCH /users/me/
      if (form.name) {
        await axios.patch(`${API_BASE_URL}/users/me/`, { name: form.name }, { headers: { Authorization: `Bearer ${token}` } });
      }

      // 2) If password fields filled -> call /change-password/
      if (form.old_password || form.new_password) {
        if (!form.old_password || !form.new_password) throw new Error('Preencha senha antiga e nova para alterar a senha.');
        await axios.post(`${API_BASE_URL}/change-password/`, { old_password: form.old_password, new_password: form.new_password }, { headers: { Authorization: `Bearer ${token}` } });
      }

      setSuccess('Dados atualizados com sucesso.');
      setForm({ ...form, old_password: '', new_password: '' });
      if (avatarFile) {
        setAvatarFile(null);
        if (typeof onAvatarUpdated === 'function') onAvatarUpdated();
        // keep preview until reloaded or fetch avatar_url if needed
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.detail) setError(err.response.data.detail);
      else setError(err.message || 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="users-content-wrapper">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <button className="back-button" onClick={onBack}>Voltar</button>
        <div />
      </div>

      <h1 className="section-title">Configurações do Usuário</h1>

      <div className="dashboard-users-card full-width-card">
        <div className="users-card-title">Altere seu nome ou senha</div>

        {loading ? (
          <div>Carregando...</div>
        ) : (
          <form className="registration-form" onSubmit={handleSave}>
            <div className="form-group">
              <label>Foto de Perfil</label>
              <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                <div style={{width:64, height:64, borderRadius:8, overflow:'hidden', background:'#f3f4f6'}}>
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="preview" style={{width:'100%', height:'100%', objectFit:'cover'}} />
                  ) : (
                    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'#9aa4ad'}}>Sem foto</div>
                  )}
                </div>
                <input type="file" accept="image/*" onChange={handleAvatarSelect} />
              </div>
            </div>

            <div className="form-group">
              <label>Nome</label>
              <input name="name" placeholder={form.name || 'Seu nome'} value={form.name} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>Senha Atual</label>
              <input name="old_password" placeholder='*****' type="password" value={form.old_password} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label>Nova Senha</label>
              <input name="new_password" placeholder='*****' type="password" value={form.new_password} onChange={handleChange} />
            </div>

            {error && <p className="form-status-message error-message">{error}</p>}
            {success && <p className="form-status-message success-message">{success}</p>}

            <div className="form-actions">
              <button type="button" className="cancel-button" onClick={onBack} disabled={saving}>Cancelar</button>
              <button type="submit" className="login-button" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default UserSettingsSection;
