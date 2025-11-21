import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizzesSection.css';
import AttemptDetailModal from '../components/AttemptDetailModal';

const TrialStatsSection = ({ trialId, onBack }) => {
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [attemptsPage, setAttemptsPage] = useState(1);
  const ATTEMPTS_PAGE_SIZE = 10;
  const [selectedAttemptId, setSelectedAttemptId] = useState(null);
  const [attemptDetailOpen, setAttemptDetailOpen] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/admin/trials/${Number(trialId)}/stats`, { headers: { Authorization: `Bearer ${token}` } });
        setStatsData(res.data);
      } catch (err) {
        console.error('Erro ao buscar estatísticas da trilha:', err.response ? err.response.data : err.message);
        setError(err.response && err.response.data ? JSON.stringify(err.response.data) : 'Falha ao carregar estatísticas');
      } finally {
        setLoading(false);
      }
    };
    if (trialId) fetchStats();
  }, [trialId]);

  const formatMsToHMS = (ms) => {
    if (ms === null || ms === undefined) return '—';
    const totalSec = Math.floor(Number(ms) / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  return (
    <div className="section-content-wrapper">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <h1>Estatísticas da Trilha {statsData ? `— ${statsData.title || statsData.name || ''}` : ''}</h1>
        <div>
          <button className="btn-secondary" onClick={onBack}>Voltar</button>
        </div>
      </div>

      {loading && <div>Carregando estatísticas...</div>}
      {error && <div className="error">{error}</div>}

      {statsData && (
        <div style={{marginTop:12}}>
          <div style={{display:'flex', gap:8, marginBottom:12}}>
            <button className={`btn-secondary ${pageIndex===0? 'active':''}`} onClick={() => setPageIndex(0)}>Resumo</button>
            <button className={`btn-secondary ${pageIndex===1? 'active':''}`} onClick={() => setPageIndex(1)}>Por Questão</button>
            <button className={`btn-secondary ${pageIndex===2? 'active':''}`} onClick={() => setPageIndex(2)}>Tentativas</button>
          </div>

          {pageIndex === 0 && (
            <div>
              <div style={{display:'flex', gap:16, marginTop:8}}>
                <div><strong>Tentativas:</strong> {statsData.attempts_count}</div>
                <div><strong>Avg score:</strong> {statsData.avg_score ?? '—'}</div>
                <div><strong>Avg %:</strong> {statsData.avg_percent ? `${Number(statsData.avg_percent).toFixed(2)}%` : '—'}</div>
                <div><strong>Avg tempo:</strong> {formatMsToHMS(statsData.avg_time_ms)}</div>
              </div>
              <div style={{marginTop:12}}>
                <p>Resumo rápido: {statsData.attempts_count} tentativas, média de pontos {statsData.avg_score ?? '—'}.</p>
              </div>
            </div>
          )}

          {pageIndex === 1 && (
            <div>
              <h3 style={{marginTop:0}}>Questões — Resumo</h3>
              <div className="table-scroll">
                <table className="quizzes-table">
                  <thead>
                    <tr><th>ID</th><th>Quiz</th><th>Texto</th><th>Tentativas</th><th>Acertos</th><th>Erros</th><th>% Acerto</th><th>Tempo médio</th></tr>
                  </thead>
                  <tbody>
                    {Array.isArray(statsData.per_question) && statsData.per_question.map(qp => (
                      <tr key={qp.question_id}>
                        <td>{qp.question_id}</td>
                        <td style={{maxWidth:220, overflow:'hidden', textOverflow:'ellipsis'}}>{qp.quiz_title ?? (qp.quiz_id ? `#${qp.quiz_id}` : '—')}</td>
                        <td style={{maxWidth:400, overflow:'hidden', textOverflow:'ellipsis'}}>{qp.text ?? '—'}</td>
                        <td>{qp.total_attempts}</td>
                        <td>{qp.correct_count}</td>
                        <td>{qp.incorrect_count}</td>
                        <td>{qp.correct_pct ? `${Number(qp.correct_pct).toFixed(1)}%` : '—'}</td>
                        <td>{formatMsToHMS(qp.avg_time_ms)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="stats-top-wrapper">
                <div className="stat-column">
                  <h4>Mais acertadas</h4>
                  <div className="stat-list">
                    {Array.isArray(statsData.top_correct_questions) && statsData.top_correct_questions.map(p => (
                      <div className="stat-item" key={p.question_id}>
                        <div className="stat-question">{p.question_id} — {p.text ?? '—'}</div>
                        <div style={{fontSize:12, color:'#666'}}>{p.quiz_title ?? (p.quiz_id ? `Quiz #${p.quiz_id}` : '')}</div>
                        <div className="stat-badge correct">{p.correct_pct ? `${Number(p.correct_pct).toFixed(1)}%` : '—'}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="stat-column">
                  <h4>Mais erradas</h4>
                  <div className="stat-list">
                    {Array.isArray(statsData.top_incorrect_questions) && statsData.top_incorrect_questions.map(p => (
                      <div className="stat-item" key={p.question_id}>
                        <div className="stat-question">{p.question_id} — {p.text ?? '—'}</div>
                        <div style={{fontSize:12, color:'#666'}}>{p.quiz_title ?? (p.quiz_id ? `Quiz #${p.quiz_id}` : '')}</div>
                        <div className="stat-badge incorrect">{p.incorrect_count} erros</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {pageIndex === 2 && (
            <div>
              <h3>Tentativas — Página {attemptsPage}</h3>
              <div className="table-scroll">
                <table className="quizzes-table">
                  <thead>
                    <tr><th>#</th><th>Usuário</th><th>Data</th><th>Pontuação</th><th>Ações</th></tr>
                  </thead>
                  <tbody>
                    {Array.isArray(statsData.attempts) && (
                      (() => {
                        const start = (attemptsPage - 1) * ATTEMPTS_PAGE_SIZE;
                        const slice = statsData.attempts.slice(start, start + ATTEMPTS_PAGE_SIZE);
                        return slice.map(a => (
                          <tr key={a.id}>
                            <td>{a.id}</td>
                            <td>{a.user_name ?? a.user_id ?? '—'}</td>
                            <td>{a.finished_at ?? a.started_at ?? '—'}</td>
                            <td>{a.total_score ?? (a.report_json && a.report_json.total_score) ?? '—'}</td>
                            <td>
                              <button className="btn-secondary" onClick={() => { setSelectedAttemptId(a.id); setAttemptDetailOpen(true); }}>Abrir</button>
                            </td>
                          </tr>
                        ));
                      })()
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:12}}>
                <div>
                  <button className="btn-secondary" onClick={() => setAttemptsPage(p => Math.max(1, p-1))} disabled={attemptsPage===1}>Anterior</button>
                  <button className="btn-secondary" onClick={() => setAttemptsPage(p => p+1)} style={{marginLeft:8}} disabled={(statsData.attempts && attemptsPage*ATTEMPTS_PAGE_SIZE >= (statsData.attempts.length||0))}>Próxima</button>
                </div>
                <div>
                  <small>{statsData.attempts ? `${Math.min((attemptsPage-1)*ATTEMPTS_PAGE_SIZE+1, statsData.attempts.length)}-${Math.min(attemptsPage*ATTEMPTS_PAGE_SIZE, statsData.attempts.length)} de ${statsData.attempts.length}` : ''}</small>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <AttemptDetailModal attemptId={selectedAttemptId} isOpen={attemptDetailOpen} onClose={() => { setAttemptDetailOpen(false); setSelectedAttemptId(null); }} isTrial={true} />
    </div>
  );
};

export default TrialStatsSection;
