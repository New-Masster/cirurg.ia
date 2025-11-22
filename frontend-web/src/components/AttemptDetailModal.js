import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const AttemptDetailModal = ({ attemptId, isOpen, onClose, isTrial }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [showRawReport, setShowRawReport] = useState(false);
  const [showRawAnswers, setShowRawAnswers] = useState(false);

  useEffect(() => {
    if (!isOpen || !attemptId) return;
    const fetchAttempt = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('userToken');
        const endpoint = isTrial ? `${API_BASE_URL}/trials/attempts/${attemptId}` : `${API_BASE_URL}/attempts/${attemptId}`;
        const res = await axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } });
        setData(res.data);
      } catch (err) {
        console.error('Erro ao buscar tentativa:', err.response ? err.response.data : err.message);
        setError(err.response && err.response.data ? JSON.stringify(err.response.data) : 'Falha ao buscar tentativa');
      } finally {
        setLoading(false);
      }
    };
    fetchAttempt();
  }, [attemptId, isOpen, isTrial]);

  return (
    <Modal isOpen={Boolean(isOpen)} onClose={onClose} title={`Tentativa ${attemptId}`}>
      {loading && <div>Carregando tentativa...</div>}
      {error && <div className="error">{error}</div>}
      {data && (
        <div style={{maxHeight: '70vh', overflow: 'auto'}}>
          <div style={{display:'flex', gap:12, alignItems:'center', flexWrap:'wrap'}}>
            <div><strong>ID:</strong> {data.id}</div>
            <div><strong>Usuário:</strong> {data.user_name ?? data.user_id}</div>
            <div><strong>Status:</strong> {data.status}</div>
            <div><strong>Pontos:</strong> {data.total_score ?? (data.report_json && data.report_json.total_score) ?? (data.report && data.report.total_score) ?? '—'}</div>
          </div>

          <h4 style={{marginTop:12}}>Relatório</h4>
          {/* Trial attempts contain 'report' or 'report_json' and a 'quizzes' array with per-quiz reports */}
          { (data.report_json || data.report || data.quizzes) ? (
            <div>
              <div style={{display:'flex', gap:12, alignItems:'center', marginTop:6}}>
                <div><strong>Total:</strong> {(data.report_json && data.report_json.total_score) ?? (data.report && data.report.total_score) ?? '—'}</div>
                <div><strong>Max:</strong> {(data.report_json && data.report_json.max_score) ?? (data.report && data.report.max_score) ?? '—'}</div>
                <div><strong>%:</strong> {((data.report_json && data.report_json.percent) ?? (data.report && data.report.percent)) ? `${Number((data.report_json && data.report_json.percent) ?? (data.report && data.report.percent)).toFixed(2)}%` : '—'}</div>
                <button className="btn-secondary" style={{marginLeft:12}} onClick={() => setShowRawReport(s => !s)}>{showRawReport ? 'Ocultar JSON' : 'Mostrar JSON'}</button>
              </div>

              {/* If this is a trial attempt, render per-quiz reports */}
              {Array.isArray(data.quizzes) && data.quizzes.length > 0 ? (
                <div style={{marginTop:10}}>
                  <h5>Quizzes na tentativa</h5>
                  {data.quizzes.map(q => (
                    <div key={q.quiz_id} style={{marginTop:10, padding:8, border:'1px solid #eee', borderRadius:8}}>
                      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <div><strong>Quiz:</strong> {q.quiz_id} {q.title ? `— ${q.title}` : ''}</div>
                        <div><strong>Pontos:</strong> {q.score ?? (q.report && q.report.total_score) ?? '—'}</div>
                      </div>
                      <div style={{marginTop:8}}>
                        {q.report && q.report.per_question ? (
                          <table className="quizzes-table">
                            <thead><tr><th>Q ID</th><th>Questão</th><th>Selecionada</th><th>Correta</th><th>Acertou</th><th>Tempo (ms)</th></tr></thead>
                            <tbody>
                              {q.report.per_question.map(p => (
                                <tr key={`${q.quiz_id}-${p.question_id}`}>
                                  <td>{p.question_id}</td>
                                  <td style={{maxWidth:400, overflow:'hidden', textOverflow:'ellipsis'}}>{p.question_text ?? p.text ?? '—'}</td>
                                  <td style={{maxWidth:240, overflow:'hidden', textOverflow:'ellipsis'}}>{p.selected_answer_text ?? (p.selected_answer_id ?? '—')}</td>
                                  <td style={{maxWidth:240, overflow:'hidden', textOverflow:'ellipsis'}}>{p.correct_answer_text ?? (p.correct_answer_id ?? '—')}</td>
                                  <td>{p.is_correct ? 'Sim' : 'Não'}</td>
                                  <td>{p.time_spent_ms ?? '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div style={{fontSize:13, color:'#666'}}>Sem relatório por-questão para este quiz.</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // fallback for single-quiz (non-trial) attempts
                data.report_json ? (
                  <div style={{marginTop:8}}>
                    <strong>Por questão:</strong>
                    <div style={{marginTop:6}}>
                      {Array.isArray(data.report_json.per_question) ? (
                        <table className="quizzes-table">
                          <thead>
                            <tr><th>Q ID</th><th>Questão</th><th>Selecionada</th><th>Correta</th><th>Acertou</th><th>Tempo (ms)</th></tr>
                          </thead>
                          <tbody>
                            {data.report_json.per_question.map(p => (
                              <tr key={p.question_id}>
                                <td>{p.question_id}</td>
                                <td style={{maxWidth:400, overflow:'hidden', textOverflow:'ellipsis'}}>{p.question_text ?? '—'}</td>
                                <td style={{maxWidth:240, overflow:'hidden', textOverflow:'ellipsis'}}>{p.selected_answer_text ?? (p.selected_answer_id ?? '—')}</td>
                                <td style={{maxWidth:240, overflow:'hidden', textOverflow:'ellipsis'}}>{p.correct_answer_text ?? (p.correct_answer_id ?? '—')}</td>
                                <td>{p.is_correct ? 'Sim' : 'Não'}</td>
                                <td>{p.time_spent_ms ?? '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : <pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(data.report_json, null, 2)}</pre>}
                      {showRawReport && <pre style={{whiteSpace:'pre-wrap', marginTop:8}}>{JSON.stringify(data.report_json, null, 2)}</pre>}
                    </div>
                  </div>
                ) : <div>Sem relatório disponível.</div>
              )}

              {showRawReport && (
                <div style={{marginTop:12}}>
                  <h5>Raw trial report JSON</h5>
                  <pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(data.report_json || data.report || {}, null, 2)}</pre>
                </div>
              )}

            </div>
          ) : <div>Sem relatório disponível.</div>}

          <h4 style={{marginTop:12}}>Answers JSON</h4>
          <div style={{display:'flex', gap:8, alignItems:'center'}}>
            <button className="btn-secondary" onClick={() => setShowRawAnswers(s => !s)}>{showRawAnswers ? 'Ocultar JSON' : 'Mostrar JSON'}</button>
            {data.answers_json && <small style={{color:'#666'}}>{`( ${Object.keys(data.answers_json || {}).length} chaves )`}</small>}
          </div>
          {showRawAnswers && (data.answers_json ? <pre style={{whiteSpace:'pre-wrap', marginTop:8}}>{JSON.stringify(data.answers_json, null, 2)}</pre> : <div style={{marginTop:8}}>Sem dados de respostas.</div>)}
        </div>
      )}
    </Modal>
  );
};

export default AttemptDetailModal;
