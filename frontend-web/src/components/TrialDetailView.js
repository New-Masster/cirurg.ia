
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { FiChevronDown, FiChevronUp, FiToggleLeft, FiToggleRight } from 'react-icons/fi';
import './TrialDetailView.css';

const TrialDetailView = ({ trialId, onBack, onUpdated }) => {
  const [trial, setTrial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedQuizIds, setExpandedQuizIds] = useState(new Set());
  const [loadingQuizzes, setLoadingQuizzes] = useState(new Set());
  const [quizErrors, setQuizErrors] = useState({});
  const [activating, setActivating] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetch = async () => {
      if (!trialId) return setLoading(false);
      setLoading(true);
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/trials/${Number(trialId)}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!mounted) return;
        const data = res.data;

        // Keep quiz list lightweight; details will be loaded on-demand (lazy)
        // ensure quizzes array exists
        data.quizzes = data.quizzes || [];

        setTrial(data);
      } catch (err) {
        console.error('Erro ao buscar detalhes da trilha:', err.response ? err.response.data : err.message);
        setError('Falha ao carregar detalhes');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetch();
    return () => { mounted = false; };
  }, [trialId]);

  const toggleExpand = (quizId) => {
    setExpandedQuizIds(prev => {
      const copy = new Set(prev);
      if (copy.has(quizId)) {
        copy.delete(quizId);
        return copy;
      }

      // expanding: if details already loaded do not fetch
      const q = ((trial && trial.quizzes) || []).find(x => x.id === quizId);
      if (q && q.details) {
        copy.add(quizId);
        return copy;
      }

      // otherwise fetch quiz details lazily
      fetchQuizDetails(quizId);
      // optimistically expand
      copy.add(quizId);
      return copy;
    });
  };

  const fetchQuizDetails = async (quizId) => {
    // avoid duplicate fetches
    setLoadingQuizzes(prev => new Set(prev).add(quizId));
    setQuizErrors(prev => { const c = { ...prev }; delete c[quizId]; return c; });
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/quizzes/${quizId}`, { headers: { Authorization: `Bearer ${token}` } });
      const details = res.data;
      // attach details to the quiz in trial state
      setTrial(prev => {
        if (!prev) return prev;
        const copy = { ...prev };
        copy.quizzes = (copy.quizzes || []).map(q => q.id === quizId ? { ...q, details } : q);
        return copy;
      });
    } catch (err) {
      console.error('Erro ao buscar quiz:', err.response ? err.response.data : err.message);
      setQuizErrors(prev => ({ ...prev, [quizId]: err.response && err.response.data ? JSON.stringify(err.response.data) : String(err.message) }));
    } finally {
      setLoadingQuizzes(prev => { const s = new Set(prev); s.delete(quizId); return s; });
    }
  };

  const handleActivate = async () => {
    if (!trial) return;
    const ok = window.confirm(`${trial.is_active ? 'Desativar' : 'Ativar'} trilha "${trial.name}"?`);
    if (!ok) return;
    setActivating(true);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.patch(`${API_BASE_URL}/trials/${Number(trial.id)}/active`, { is_active: !trial.is_active }, { headers: { Authorization: `Bearer ${token}` } });
      setTrial(prev => ({ ...prev, is_active: res.data.is_active }));
      if (onUpdated) onUpdated();
      alert('Trilha atualizada');
    } catch (err) {
      console.error('Erro ao atualizar trilha:', err.response ? err.response.data : err.message);
      alert('Falha ao atualizar trilha');
    } finally {
      setActivating(false);
    }
  };

  if (loading) return <div>Carregando...</div>;
  if (error) return <div>{error}</div>;
  if (!trial) return <div>Trilha não encontrada.</div>;

  return (
    <div className="trial-detail">
      <div className="trial-header">
        <div>
          <h2>{trial.name}</h2>
          <div className="trial-meta">{trial.category || ''} • Criado em: {trial.created_at || '—'}</div>
        </div>
        <div className="trial-actions">
          {onBack && <button className="btn-secondary" onClick={onBack}>Voltar</button>}
          <button className={`btn-primary ${activating ? 'btn-loading' : ''}`} onClick={handleActivate} title={trial.is_active ? 'Desativar trilha' : 'Ativar trilha'} disabled={activating}>
            {activating ? <span className="spinner" aria-hidden /> : (trial.is_active ? <><FiToggleRight style={{marginRight:8}}/>Ativa</> : <><FiToggleLeft style={{marginRight:8}}/>Inativa</>)}
          </button>
        </div>
      </div>

      <div className="trial-resume">
        <p>{trial.resume}</p>
        {trial.image && <img className="trial-image" src={trial.image && trial.image.startsWith('http') ? trial.image : `${API_BASE_URL}${trial.image}`} alt="trials" />}
      </div>

      <div style={{marginTop:18}}>
        <h3>Quizzes ({trial.quizzes ? trial.quizzes.length : 0})</h3>
        <div style={{display:'grid', gap:12}}>
          {((trial.quizzes) || []).map(q => {
            const details = q.details || {};
            const isExpanded = expandedQuizIds.has(q.id);
            const questions = details.questions || [];
            return (
              <div key={q.id} style={{border:'1px solid #e6e6e6', padding:12, borderRadius:6}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                  <div>
                    <strong>{q.title || details.title || q.name}</strong>
                    <div style={{color:'#666', fontSize:13}}>{details.num_questions || questions.length || q.num_questions || 0} perguntas</div>
                  </div>
                  <div style={{display:'flex', gap:8, alignItems:'center'}}>
                    <button className="btn-secondary" onClick={() => toggleExpand(q.id)}>
                      {isExpanded ? <><FiChevronUp/> Ocultar</> : <><FiChevronDown/> Ver perguntas</>}
                    </button>
                  </div>
                </div>
                {isExpanded && (
                  <div style={{marginTop:12}}>
                    {loadingQuizzes.has(q.id) && <div style={{color:'#666'}}>Carregando perguntas...</div>}
                    {quizErrors[q.id] && (
                      <div style={{color:'crimson'}}>
                        Erro ao carregar perguntas: {quizErrors[q.id]}
                        <div style={{marginTop:8}}>
                          <button className="btn-secondary" onClick={() => fetchQuizDetails(q.id)}>Tentar novamente</button>
                        </div>
                      </div>
                    )}
                    {!loadingQuizzes.has(q.id) && !quizErrors[q.id] && (
                      <>
                        {questions.length === 0 && <div style={{color:'#666'}}>Nenhuma pergunta disponível</div>}
                        {questions.map((quest, idx) => (
                          <div key={quest.id || idx} style={{padding:8, borderTop: '1px solid #f0f0f0'}}>
                            <div style={{fontWeight:600}}>{idx+1}. {quest.text}</div>
                            {quest.options && (
                              <ul style={{marginTop:6}}>
                                {quest.options.map(opt => (
                                  <li key={opt.id} style={{color: opt.is_correct ? 'green' : 'inherit'}}>
                                    {opt.text} {opt.is_correct ? '✓' : ''}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TrialDetailView;
