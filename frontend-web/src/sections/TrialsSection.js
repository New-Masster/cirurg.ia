import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FiEdit, FiLink, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import publicarIcon from '../assets/icons/publicar.svg';
import arquivarIcon from '../assets/icons/arquivar.svg';
import detalhesIcon from '../assets/icons/detalhes.svg';
import estatisticasIcon from '../assets/icons/estatisticas.svg';
import ativarIcon from '../assets/icons/ativar.svg';
import desativarIcon from '../assets/icons/desativar.svg';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';

const TrialsSection = ({ onCreate, onBack, onView, onViewStats }) => {
  const [trials, setTrials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingTrialIds, setLoadingTrialIds] = useState(new Set());

  const fetchTrials = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/trials/`, { headers: { Authorization: `Bearer ${token}` } });
      setTrials(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar trilhas:', err.response ? err.response.data : err.message);
      setError('Falha ao buscar trilhas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTrials(); }, []);

  const handleActivate = async (t) => {
    const ok = window.confirm(`${t.is_active ? 'Desativar' : 'Ativar'} trilha "${t.name}"?`);
    if (!ok) return;
    setLoadingTrialIds(prev => new Set(prev).add(t.id));
    try {
      const token = localStorage.getItem('userToken');
      await axios.patch(`${API_BASE_URL}/trials/${Number(t.id)}/active`, { is_active: !t.is_active }, { headers: { Authorization: `Bearer ${token}` } });
      await fetchTrials();
      alert('Atualizado');
    } catch (err) {
      console.error('Erro ao atualizar trilha:', err.response ? err.response.data : err.message);
      alert('Falha ao atualizar trilha. Veja console para detalhes.');
    } finally {
      setLoadingTrialIds(prev => { const s = new Set(prev); s.delete(t.id); return s; });
    }
  };

  const handlePublish = async (t) => {
    if (!t || !t.id) return;
    const ok = window.confirm(`Publicar trilha "${t.name || t.id}"?`);
    if (!ok) return;
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/trials/${Number(t.id)}/publish`, null, { headers: { Authorization: `Bearer ${token}` } });
      await fetchTrials();
      alert('Trilha publicada com sucesso');
    } catch (err) {
      console.error('Erro ao publicar trilha:', err.response ? err.response.data : err.message);
      alert('Falha ao publicar trilha. Veja console para detalhes.');
    }
  };

  const handleArchive = async (t) => {
    if (!t || !t.id) return;
    const ok = window.confirm(`Arquivar trilha "${t.name || t.id}"?`);
    if (!ok) return;
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/trials/${Number(t.id)}/archive`, null, { headers: { Authorization: `Bearer ${token}` } });
      await fetchTrials();
      alert('Trilha arquivada com sucesso');
    } catch (err) {
      console.error('Erro ao arquivar trilha:', err.response ? err.response.data : err.message);
      alert('Falha ao arquivar trilha. Veja console para detalhes.');
    }
  };

  return (
    <div className="quizzes-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Criação e Edição de Trilhas</h1>
        <div>
          {onBack && <button className="btn-secondary" onClick={onBack}>Voltar</button>}
          <button className="btn-primary" style={{marginLeft:8}} onClick={() => onCreate && onCreate()}>Criar Trilha</button>
        </div>
      </div>

      <div className="quizzes-list">
        {loading && <div>Carregando trilhas...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && trials.length === 0 && (
          <div>Nenhuma trilha encontrada.</div>
        )}
        {!loading && !error && trials.length > 0 && (
          <table className="quizzes-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                  <th>Categoria</th>
                  <th>Quizzes</th>
                  <th>Ativa</th>
                  <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {trials.map(t => (
                <tr key={t.id}>
                  <td>{t.id}</td>
                  <td>{t.name}</td>
                  <td>{t.category || '—'}</td>
                    <td>{t.num_quizzes || t.num_quizzes === 0 ? t.num_quizzes : '—'}</td>
                    <td className="active-cell">
                    <button className="icon-button" onClick={() => handleActivate(t)} title={t.is_active ? 'Ativa — clicar para desativar' : 'Inativa — clicar para ativar'} disabled={loadingTrialIds.has(t.id)}>
                      {loadingTrialIds.has(t.id) ? (
                        <span className="spinner" />
                      ) : (
                        <img
                          src={t.is_active ? ativarIcon : desativarIcon}
                          alt={t.is_active ? 'Ativa' : 'Inativa'}
                          title={t.is_active ? 'Ativa' : 'Inativa'}
                          style={{ width: 18, height: 18 }}
                        />
                      )}
                    </button>
                  </td>
                    <td>{t.status || '—'}</td>
                  <td>
                      <button className="btn-icon" title="Detalhes" aria-label="Detalhes" onClick={() => onView && onView(t)}>
                        <img src={detalhesIcon} alt="Detalhes" title="Detalhes" style={{width:18, height:18}} />
                      </button>
                      <button className="btn-icon btn-details" title="Estatísticas" aria-label="Estatísticas" onClick={() => onViewStats && onViewStats(t)} style={{marginLeft:8}}>
                        <img src={estatisticasIcon} alt="Estatísticas" title="Estatísticas" style={{width:18, height:18}} />
                      </button>
                      {t.status !== 'published' && (
                        <button className="btn-icon" title="Publicar" aria-label="Publicar" onClick={() => handlePublish(t)} style={{marginLeft:8}}>
                          <img src={publicarIcon} alt="Publicar" title="Publicar" style={{width:18, height:18}} />
                        </button>
                      )}
                      {t.status === 'published' && (
                        <button className="btn-icon" title="Arquivar" aria-label="Arquivar" onClick={() => handleArchive(t)} style={{marginLeft:8}}>
                          <img src={arquivarIcon} alt="Arquivar" title="Arquivar" style={{width:18, height:18}} />
                        </button>
                      )}
                      <button className="btn-icon action-spacing" title={t.is_active ? 'Desativar' : 'Ativar'} aria-label={t.is_active ? 'Desativar' : 'Ativar'} onClick={() => handleActivate(t)} style={{marginLeft:8}}>
                        <img src={t.is_active ? desativarIcon : ativarIcon} alt={t.is_active ? 'Desativar' : 'Ativar'} title={t.is_active ? 'Desativar' : 'Ativar'} style={{width:18, height:18}} />
                      </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default TrialsSection;
