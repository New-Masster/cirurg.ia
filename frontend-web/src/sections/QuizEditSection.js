import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizCreateSection.css';
import resolveImageUrl from '../utils/resolveImageUrl';
import UploadCard from '../components/UploadCard';

const emptyOption = () => ({ id: Date.now() + Math.random(), text: '' });
const emptyQuestion = () => ({ id: Date.now() + Math.random(), text: '', image: null, options: [emptyOption(), emptyOption()], correctIndex: 0 });

const QuizEditSection = ({ quizId, onBack, onSaved }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Geral');
  const [image, setImage] = useState(null);
  const [resume, setResume] = useState('');
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  // debounced search
  useEffect(() => {
    let mounted = true;
    if (!searchQuery || searchQuery.trim() === '') { setSearchResults([]); return; }
    const tid = setTimeout(async () => {
      if (!mounted) return;
      setSearching(true);
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/questions/search`, { params: { q: searchQuery }, headers: { Authorization: `Bearer ${token}` } });
        if (!mounted) return;
        setSearchResults(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error('Erro ao buscar questões:', err.response ? err.response.data : err.message);
        setSearchResults([]);
      } finally {
        if (mounted) setSearching(false);
      }
    }, 400);
    return () => { mounted = false; clearTimeout(tid); };
  }, [searchQuery]);

  useEffect(() => {
    let mounted = true;
    const fetchQuiz = async () => {
      setLoading(true);
      setError(null);
  try {
    const id = Number(quizId);
    if (!id || Number.isNaN(id)) throw new Error('ID do quiz não fornecido ou inválido');
    const token = localStorage.getItem('userToken');
    const res = await axios.get(`${API_BASE_URL}/quizzes/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!mounted) return;
      const q = res.data;
        setTitle(q.title || '');
        setCategory(q.category || 'Geral');
        // quiz has separate image and resume fields
        setImage(q.image || null);
        setResume(q.resume || '');
        // map perguntas
        if (Array.isArray(q.questions) && q.questions.length > 0) {
          setQuestions(q.questions.map(qq => ({
            id: qq.id || (Date.now()+Math.random()),
            // keep reference to original question id when the question comes from catalog
            question_id: qq.id || null,
            text: qq.text || '',
            image: qq.image || null,
            options: (Array.isArray(qq.options) ? qq.options.map(o => ({ id: o.id || (Date.now()+Math.random()), text: o.text || '' })) : [emptyOption(), emptyOption()]),
            correctIndex: qq.options ? qq.options.findIndex(o => o.is_correct) : 0,
            // snapshot to detect edits against original catalog question
            _original_snapshot: {
              text: qq.text || '',
              image: qq.image || null,
              options: (Array.isArray(qq.options) ? qq.options.map(o => o.text || '') : []),
              correctIndex: qq.options ? qq.options.findIndex(o => o.is_correct) : 0
            }
          })));
        } else {
          setQuestions([emptyQuestion()]);
        }
      } catch (err) {
        console.error('Erro ao carregar quiz:', err.response ? err.response.data : err.message);
        if (mounted) {
          if (err.response && err.response.status === 404) setError(`Quiz não encontrado (id: ${quizId})`);
          else if (err.message && err.message.includes('ID do quiz')) setError('ID do quiz não foi fornecido');
          else setError('Falha ao carregar quiz');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchQuiz();
    return () => { mounted = false; };
  }, [quizId]);

  const handleImageChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(f);
  };

  const addQuestion = () => setQuestions(qs => [...qs, emptyQuestion()]);
  const removeQuestion = (id) => setQuestions(qs => qs.filter(q => q.id !== id));
  const updateQuestion = (id, patch) => setQuestions(qs => qs.map(q => q.id === id ? { ...q, ...patch } : q));
  const addOption = (qId) => setQuestions(qs => qs.map(q => q.id === qId ? { ...q, options: [...q.options, emptyOption()] } : q));
  const removeOption = (qId, optId) => setQuestions(qs => qs.map(q => q.id === qId ? { ...q, options: q.options.filter(o => o.id !== optId) } : q));
  const setOptionText = (qId, optId, text) => setQuestions(qs => qs.map(q => q.id === qId ? { ...q, options: q.options.map(o => o.id === optId ? { ...o, text } : o) } : q));
  const setCorrectIndex = (qId, idx) => updateQuestion(qId, { correctIndex: idx });

  const isExistingQuestionEdited = (q) => {
    if (!q || !q.question_id || !q._original_snapshot) return false;
    if ((q.text || '') !== (q._original_snapshot.text || '')) return true;
    if ((q.image || null) !== (q._original_snapshot.image || null)) return true;
    if ((q.correctIndex || 0) !== (q._original_snapshot.correctIndex || 0)) return true;
    const origOpts = q._original_snapshot.options || [];
    const currOpts = Array.isArray(q.options) ? q.options.map(o => o.text || '') : [];
    if (origOpts.length !== currOpts.length) return true;
    for (let i = 0; i < origOpts.length; i++) if (origOpts[i] !== currOpts[i]) return true;
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      category,
      title,
      resume,
      image,
      questions: questions.map(q => {
        // If question came from existing catalog and was NOT edited, send reference to reuse existing question
        if (q.question_id && !isExistingQuestionEdited(q)) return { question_id: q.question_id };
        // Otherwise send full question payload (this will create a new question on server)
        return { text: q.text, image: q.image, options: q.options.map(o => ({ text: o.text })), correctIndex: q.correctIndex };
      })
    };
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.put(`${API_BASE_URL}/quizzes/${quizId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      alert('Quiz atualizado com sucesso');
      if (onSaved) onSaved(res.data);
    } catch (err) {
      console.error('Erro ao atualizar quiz:', err.response ? err.response.data : err.message);
      const detail = err.response && err.response.data && err.response.data.detail;
      if (detail) {
        alert(typeof detail === 'string' ? detail : JSON.stringify(detail));
      } else {
        alert('Falha ao atualizar quiz. Veja console para detalhes.');
      }
    }
  };

  const handleQuestionImage = (qId, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateQuestion(qId, { image: reader.result });
    reader.readAsDataURL(file);
  };

  return (
    <div className="quiz-create-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Editar Quiz</h1>
        <div>
          <button className="btn-secondary" onClick={onBack}>Voltar</button>
        </div>
      </div>

      <div className="registration-form-quiz">
        {loading ? <div>Carregando...</div> : error ? <div className="error">{error}</div> : (
          <form onSubmit={handleSubmit}>
            <div className="quiz-top-row" style={{display:'flex', gap:12}}>
              <div style={{flex:1}}>
                <label>Categoria</label>
                <input value={category} onChange={e => setCategory(e.target.value)} />
              </div>
              <div style={{flex:2}}>
                <label>Título</label>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título do quiz" required />
              </div>
              <div style={{flex:2}}>
                <label>Resumo (apresentado antes de iniciar)</label>
                <textarea value={resume} onChange={e => setResume(e.target.value)} placeholder="Breve descrição do quiz, exibida na tela de início" style={{width:'100%', minHeight:80, padding:8, borderRadius:6, border:'1px solid #dfeaf6'}} />
              </div>
              <div style={{flex:1}}>
                <label>Imagem (opcional)</label>
                <UploadCard id="quiz-edit-image-input" preview={image} onFileChange={f => { if (!f) return; const reader = new FileReader(); reader.onload = () => setImage(reader.result); reader.readAsDataURL(f); }} onClear={() => setImage(null)} size="small" />
              </div>
            </div>

            <div style={{marginTop:18}}>
              <h3 className="token-primary">Questões</h3>
              <div style={{marginTop:8, marginBottom:12, display:'flex', gap:8, alignItems:'center'}}>
                <input placeholder="Buscar questões existentes por texto" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{flex:1, padding:8, borderRadius:6, border:'1px solid #e6eef7'}} />
                <button type="button" className="btn-secondary" onClick={async () => {
                  if (!searchQuery || searchQuery.trim()==='') return;
                  setSearching(true);
                  try {
                    const token = localStorage.getItem('userToken');
                    const res = await axios.get(`${API_BASE_URL}/questions/search`, { params: { q: searchQuery }, headers: { Authorization: `Bearer ${token}` } });
                    setSearchResults(Array.isArray(res.data) ? res.data : []);
                  } catch (err) {
                    console.error('Erro ao buscar questões:', err.response ? err.response.data : err.message);
                    setSearchResults([]);
                  } finally {
                    setSearching(false);
                  }
                }}>{searching ? 'Buscando...' : 'Buscar'}</button>
              </div>
              {searchResults && searchResults.length > 0 && (
                <div style={{marginBottom:12}}>
                  <strong>Resultados:</strong>
                  <div style={{display:'flex', flexDirection:'column', gap:8, marginTop:8}}>
                    {searchResults.map(r => (
                      <div key={r.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:8, border:'1px solid #eef6ff', borderRadius:6}}>
                        <div style={{flex:1}}>
                          <div style={{fontWeight:600}}>{r.text}</div>
                          <div style={{color:'#666', fontSize:12}}>Alternativas: {r.answers ? r.answers.length : 0} • ID: {r.id}</div>
                        </div>
                        <div>
                          <button type="button" className="btn-primary" onClick={() => {
                            const existing = {
                              id: Date.now() + Math.random(),
                              question_id: r.id,
                              text: r.text,
                              image: r.photo || null,
                              options: (r.answers || []).map(a => ({ id: a.id, text: a.text })),
                              correctIndex: (r.answers || []).findIndex(a => a.is_correct)
                            };
                            setQuestions(qs => [...qs, existing]);
                          }}>Adicionar</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {questions.map((q, idx) => (
                <div key={q.id} className="question-card">
                  {/* show alert when editing an existing (catalog) question: editing will create a new question */}
                  {q.question_id && isExistingQuestionEdited(q) && (
                    <div style={{background:'#fff4e5', border:'1px solid #ffdca8', padding:10, borderRadius:6, marginBottom:10}}>
                      <strong>Atenção:</strong> você está editando uma questão existente. As alterações aqui resultarão na criação de uma nova questão (a questão original no catálogo não será alterada). Se quiser modificar a questão original para todos os quizzes, edite-a via a página de perguntas.
                    </div>
                  )}
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <strong className="token-primary">Questão {idx+1}</strong>
                    <div>
                      <button type="button" className="btn-secondary" onClick={() => removeQuestion(q.id)} disabled={questions.length === 1}>Remover</button>
                    </div>
                  </div>

                  <div style={{marginTop:10}}>
                    <textarea placeholder="Texto da questão" value={q.text} onChange={e => updateQuestion(q.id, { text: e.target.value })} style={{width:'100%', minHeight:80, padding:10, borderRadius:6, border:'1px solid #dfeaf6'}} />
                  </div>

                  <div style={{marginTop:10}}>
                    <label>Imagem da questão (opcional)</label>
                    <UploadCard id={`qeditimg-${q.id}`} preview={q.image} onFileChange={file => handleQuestionImage(q.id, file)} onClear={() => updateQuestion(q.id, { image: null })} size="small" />
                  </div>

                  <div style={{marginTop:12}}>
                    <strong>Opções</strong>
                    {q.options.map((o, oi) => (
                      <div key={o.id} className="options-row" style={{marginTop:8}}>
                        <input type="radio" name={`correct-${q.id}`} checked={q.correctIndex === oi} onChange={() => setCorrectIndex(q.id, oi)} />
                        <input value={o.text} placeholder={`Opção ${oi+1}`} onChange={e => setOptionText(q.id, o.id, e.target.value)} style={{flex:1, padding:8, borderRadius:6, border:'1px solid #e6eef7'}} />
                        <div className="option-actions">
                          <button type="button" className="btn-secondary" onClick={() => removeOption(q.id, o.id)} disabled={q.options.length <= 2}>Remover</button>
                        </div>
                      </div>
                    ))}
                    <div style={{marginTop:8}}>
                      <button type="button" className="btn-primary" onClick={() => addOption(q.id)}>Adicionar opção</button>
                    </div>
                  </div>
                </div>
              ))}

              <div>
                <button type="button" className="btn-primary" onClick={addQuestion}>Adicionar questão</button>
              </div>
            </div>

            <div className="form-actions" style={{marginTop:18, display:'flex', justifyContent:'flex-end', gap:12}}>
              <button type="submit" className="btn-primary">Salvar alterações</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default QuizEditSection;
