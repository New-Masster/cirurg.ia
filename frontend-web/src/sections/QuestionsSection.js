import React, { useEffect, useState } from 'react';
import { FiEdit, FiTrash2 } from 'react-icons/fi';
import axios from 'axios';
import QuestionEditModal from '../components/QuestionEditModal';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';

const QuestionsSection = ({ onBack }) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const fetchQuestions = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.get(`${API_BASE_URL}/questions/`, { headers: { Authorization: `Bearer ${token}` } });
      setQuestions(res.data || []);
    } catch (err) {
      console.error('Erro ao buscar questões:', err.response ? err.response.data : err.message);
      setError('Falha ao buscar questões');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchQuestions(); }, []);

  const handleDelete = async (question) => {
    if (!question || !question.id) return;
    const ok = window.confirm(`Excluir questão #${question.id}? Esta ação é irreversível e só é permitida se a questão não estiver ligada a quizzes.`);
    if (!ok) return;
    try {
      const token = localStorage.getItem('userToken');
      await axios.delete(`${API_BASE_URL}/questions/${Number(question.id)}`, { headers: { Authorization: `Bearer ${token}` } });
      await fetchQuestions();
      alert('Questão excluída com sucesso');
    } catch (err) {
      console.error('Erro ao excluir questão:', err.response ? err.response.data : err.message);
      if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
      else alert('Falha ao excluir questão. Veja console para detalhes.');
    }
  };

  const handleEdit = async (question) => {
    if (!question || !question.id) return;
    setEditingQuestionId(Number(question.id));
    setShowEditModal(true);
  };

  return (
    <div className="quizzes-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Criação e Edição de Questões</h1>
        <div>
          {onBack && <button className="btn-secondary" onClick={onBack}>Voltar</button>}
          <button className="btn-primary" style={{marginLeft:8}} onClick={() => { setEditingQuestionId(null); setShowEditModal(true); }}>Criar questão</button>
        </div>
      </div>

      <div className="quizzes-list">
        {loading && <div>Carregando questões...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && questions.length === 0 && (
          <div>Nenhuma questão encontrada.</div>
        )}
        {!loading && !error && questions.length > 0 && (
          <div className="users-table-wrapper">
            <table className="users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Texto</th>
                  <th>Criado por</th>
                  <th>Usada em quizzes</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {questions.map(q => (
                  <tr key={q.id}>
                    <td style={{fontFamily: 'monospace'}}>{q.id}</td>
                    <td style={{maxWidth:400, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}} title={q.text}>{q.text}</td>
                    <td>{(q.creator_name) ? q.creator_name : ((q.created_by !== null && q.created_by !== undefined) ? q.created_by : '—')}</td>
                    <td className="active-cell" style={{textAlign:'center'}}>{q.num_quizzes}</td>
                    <td className="actions-cell">
                      <button className="btn-icon" title="Editar" onClick={() => handleEdit(q)}>
                        <FiEdit size={16} />
                      </button>
                      <button className="btn-icon btn-delete" title="Excluir" onClick={() => handleDelete(q)} style={{marginLeft:8}}>
                        <FiTrash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <QuestionEditModal
          open={showEditModal}
          questionId={editingQuestionId}
          onClose={() => { setShowEditModal(false); setEditingQuestionId(null); }}
          onSaved={async () => { await fetchQuestions(); }}
        />
      )}
    </div>
  );
};

export default QuestionsSection;
