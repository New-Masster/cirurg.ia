import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const UserRegistrationSection = ({ onCancel, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    matricula: '',
    password: '',
    role: 'estudante'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    setError(null);
    setSuccess(null); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const REGISTRATION_URL = `${API_BASE_URL}/admin/register-user`; 
    const payload = {
      email: formData.email,
      matricula: formData.matricula,
      name: formData.name,
      password: formData.password,
      role: formData.role 
    };

    try {
      const token = localStorage.getItem('userToken');

      const response = await axios.post(REGISTRATION_URL, payload, {
        headers: {
          Authorization: `Bearer ${token}`, 
          'Content-Type': 'application/json',
        },
      });

      setSuccess(`Usuário ${response.data.name} (${response.data.role}) registrado com sucesso!`);
      setTimeout(() => onSave(), 2000); 

    } catch (err) {
      if (err.response) {
        const detail = err.response.data.detail;
        if (err.response.status === 409) {
          setError('Email já registrado. Use outro endereço.');
        } else if (err.response.status === 403) {
          setError('Permissão negada. Você não tem privilégios suficientes para essa ação.');
        }
        else {
          setError(`Erro ${err.response.status}: ${detail || 'Falha ao registrar usuário.'}`);
        }
      } else {
        setError('Erro de conexão. Verifique se o backend está online.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="users-content-wrapper">
        <h1 className="section-title">Cadastrar Novo Usuário</h1>
        
        <div className="dashboard-users-card full-width-card">
            <div className="users-card-title">Preencha os dados do novo usuário</div>
            
            <form className="registration-form" onSubmit={handleSubmit}>
                
                <div className="form-group">
                    <label htmlFor="name">Nome Completo</label>
                    <input type="text" id="name" value={formData.name} onChange={handleChange} required />
                </div>
                
                <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input type="email" id="email" value={formData.email} onChange={handleChange} required />
                </div>

        <div className="form-group">
          <label htmlFor="matricula">Matrícula</label>
          <input type="text" id="matricula" value={formData.matricula} onChange={handleChange} required />
        </div>

                <div className="form-group">
                    <label htmlFor="password">Senha Inicial</label>
                    <input type="password" id="password" value={formData.password} onChange={handleChange} required />
                </div>
                
        <div className="form-role-group">
          <label htmlFor="role">Tipo de Acesso</label>
          <select id="role" value={formData.role} onChange={handleChange}>
            <option value="estudante">Estudante</option>
            <option value="prof_saude">Profissional da Saúde</option>
            <option value="estagiario">Estagiário</option>
          </select>
        </div>

                {error && <p className="form-status-message error-message">{error}</p>}
                {success && <p className="form-status-message success-message">{success}</p>}

                <div className="form-actions">
                    <button type="button" className="cancel-button" onClick={onCancel} disabled={loading}>
                        Cancelar
                    </button>
                    <button type="submit" className="login-button" disabled={loading}>
                        {loading ? 'Salvando...' : 'Salvar Usuário'}
                    </button>
                </div>
            </form>
        </div>
    </div>
  );
};

export default UserRegistrationSection;