import React, { useEffect, useState } from 'react';
import { FiEdit, FiTrash2 } from 'react-icons/fi';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';
// modal removed; stats open in full page
import AttemptDetailModal from '../components/AttemptDetailModal';
import publicarIcon from '../assets/icons/publicar.svg';
import arquivarIcon from '../assets/icons/arquivar.svg';
import detalhesIcon from '../assets/icons/detalhes.svg';

const QuizzesSection = ({ onCreate, onBack, onEdit, onViewStats }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // modal-based stats were removed in favor of a full-page view
  const [selectedAttemptId, setSelectedAttemptId] = useState(null);
  const [attemptDetailOpen, setAttemptDetailOpen] = useState(false);

  // fetch function que pode ser chamada novamente após exclusões/ações
  const fetchQuizzes = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/quizzes/`, { headers: { Authorization: `Bearer ${token}` } });
      setQuizzes(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar quizzes:', err.response ? err.response.data : err.message);
      setError('Falha ao buscar quizzes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchQuizzes(); }, []);

  // helper formatting moved to the stats page; none needed here

  const handleDetails = (quiz) => {
    if (typeof onViewStats === 'function') return onViewStats(quiz);
    console.warn('onViewStats handler not provided; cannot open quiz stats page for', quiz && quiz.id);
  };

  const handleDelete = async (quiz) => {
    if (!quiz || !quiz.id) return;
    const ok = window.confirm(`Excluir quiz "${quiz.title || quiz.id}"? Esta ação é irreversível.`);
    if (!ok) return;
    try {
      const token = localStorage.getItem('userToken');
      await axios.delete(`${API_BASE_URL}/quizzes/${Number(quiz.id)}`, { headers: { Authorization: `Bearer ${token}` } });
      // recarrega lista
      await fetchQuizzes();
      alert('Quiz excluído com sucesso');
    } catch (err) {
      console.error('Erro ao excluir quiz:', err.response ? err.response.data : err.message);
      if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
      else alert('Falha ao excluir quiz. Veja console para detalhes.');
    }
  };

  const handlePublish = async (quiz) => {
    if (!quiz || !quiz.id) return;
    const ok = window.confirm(`Publicar quiz "${quiz.title || quiz.id}"?`);
    if (!ok) return;
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/quizzes/${Number(quiz.id)}/publish`, null, { headers: { Authorization: `Bearer ${token}` } });
      await fetchQuizzes();
      alert('Quiz publicado com sucesso');
    } catch (err) {
      console.error('Erro ao publicar quiz:', err.response ? err.response.data : err.message);
      if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
      else alert('Falha ao publicar quiz. Veja console para detalhes.');
    }
  };

  const handleArchive = async (quiz) => {
    if (!quiz || !quiz.id) return;
    const ok = window.confirm(`Arquivar quiz "${quiz.title || quiz.id}"?`);
    if (!ok) return;
    try {
      const token = localStorage.getItem('userToken');
      await axios.post(`${API_BASE_URL}/quizzes/${Number(quiz.id)}/archive`, null, { headers: { Authorization: `Bearer ${token}` } });
      await fetchQuizzes();
      alert('Quiz arquivado com sucesso');
    } catch (err) {
      console.error('Erro ao arquivar quiz:', err.response ? err.response.data : err.message);
      if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
      else alert('Falha ao arquivar quiz. Veja console para detalhes.');
    }
  };

  return (
    <div className="quizzes-section dashboard-users-card full-width-card">
      <div className="section-content-wrapper">
        <div className="section-header-actions">
          <h1 className="section-title">Criação e Edição de Quizzes</h1>
          <div>
            {onBack && <button className="btn-secondary" onClick={onBack}>Voltar</button>}
            <button className="btn-primary" style={{marginLeft:8}} onClick={() => onCreate && onCreate()}>Criar Quiz</button>
          </div>
        </div>

        <div className="quizzes-list">
        {loading && <div>Carregando quizzes...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && quizzes.length === 0 && (
          <div>Nenhum quiz encontrado.</div>
        )}
        {!loading && !error && quizzes.length > 0 && (
          <table className="quizzes-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Título</th>
                <th>Criado por</th>
                <th>Categoria</th>
                <th>Questões</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map(q => (
                <tr key={q.id}>
                  <td>{q.id}</td>
                  <td>{q.title || q.name || '—'}</td>
                  <td>{(q.creator_name) ? q.creator_name : (q.created_by !== null && q.created_by !== undefined ? q.created_by : '—')}</td>
                  <td>{q.category || '—'}</td>
                  <td>{Array.isArray(q.questions) ? q.questions.length : (q.num_questions || '—')}</td>
                  <td>
                        <button className="btn-icon" title="Editar" onClick={() => onEdit && onEdit({ ...q, id: Number(q.id) })}>
                      <FiEdit size={16} />
                    </button>
                        <button className="btn-icon btn-details" title="Detalhes" aria-label="Detalhes" onClick={() => handleDetails(q)} style={{marginLeft:8}}>
                          <img src={detalhesIcon} alt="Detalhes" title="Detalhes" style={{width:18, height:18}} />
                        </button>
                        {q.status !== 'published' && (
                          <button className="btn-icon btn-publish" title="Publicar" aria-label="Publicar" onClick={() => handlePublish(q)} style={{marginLeft:8}}>
                            <img src={publicarIcon} alt="Publicar" title="Publicar" style={{width:18, height:18}} />
                          </button>
                        )}
                        {q.status === 'published' && (
                          <button className="btn-icon btn-archive" title="Arquivar" aria-label="Arquivar" onClick={() => handleArchive(q)} style={{marginLeft:8}}>
                            <img src={arquivarIcon} alt="Arquivar" title="Arquivar" style={{width:18, height:18}} />
                          </button>
                        )}
                        <button className="btn-icon btn-delete" title="Excluir" onClick={() => handleDelete(q)} style={{marginLeft:8}}>
                          <FiTrash2 size={16} />
                        </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* stats modal removed; stats are served on the QuizStatsSection full page */}
      {/* Attempt detail modal */}
      <AttemptDetailModal attemptId={selectedAttemptId} isOpen={attemptDetailOpen} onClose={() => { setAttemptDetailOpen(false); setSelectedAttemptId(null); }} />
    </div>
  </div>
  );
};

export default QuizzesSection;
