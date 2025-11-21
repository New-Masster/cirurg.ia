import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizCreateSection.css';
import UploadCard from '../components/UploadCard';
import resolveImageUrl from '../utils/resolveImageUrl';

const CATEGORIES = ['Medicina', 'Odontologia', 'Enfermagem', 'Geral'];
const NEW_CATEGORY_LABEL = 'Nova categoria';

const emptyOption = () => ({ id: Date.now() + Math.random(), text: '', image: null });
const emptyQuestion = () => ({ id: Date.now() + Math.random(), text: '', image: null, options: [emptyOption(), emptyOption()], correctIndex: 0 });

const QuizCreateSection = ({ onBack }) => {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [resume, setResume] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [image, setImage] = useState(null);
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [categories, setCategories] = useState(CATEGORIES);
  const [loadingCategories, setLoadingCategories] = useState(true);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (category === NEW_CATEGORY_LABEL && (!newCategoryName || newCategoryName.trim() === '')) {
      alert('Digite o nome da nova categoria ou selecione uma existente.');
      return;
    }
    const quiz = {
      category: category === NEW_CATEGORY_LABEL ? (newCategoryName || '') : category,
      title,
      resume,
      image,
      questions: questions.map(q => {
        // if question references an existing question by id, send reference
        if (q.question_id) return { question_id: q.question_id };
        return {
          text: q.text,
          image: q.image,
          options: q.options.map(o => ({ text: o.text })),
          correctIndex: q.correctIndex || 0
        };
      })
    };

    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.post(`${API_BASE_URL}/quizzes/create`, quiz, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert(`Quiz criado com sucesso (id: ${res.data.id})`);
      // reset form
      setTitle('');
      setResume('');
      setImage(null);
      setQuestions([emptyQuestion()]);
      setCategory((categories && categories.length>0) ? categories[0] : CATEGORIES[0]);
  setNewCategoryName('');
    } catch (err) {
      console.error('Erro ao criar quiz:', err.response ? err.response.data : err.message);
      const detail = err.response && err.response.data && err.response.data.detail;
      if (detail) {
        alert(typeof detail === 'string' ? detail : JSON.stringify(detail));
      } else {
        alert('Falha ao criar quiz. Veja console para detalhes.');
      }
    }
  };

  useEffect(() => {
    let mounted = true;
    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/categories/`, { headers: { Authorization: `Bearer ${token}` } });
        if (!mounted) return;
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCategories(res.data);
          // if current category not in list, set to first
          if (!res.data.includes(category)) setCategory(res.data[0]);
        } else {
          setCategories(CATEGORIES);
        }
      } catch (err) {
        console.error('Erro ao buscar categorias:', err.response ? err.response.data : err.message);
        setCategories(CATEGORIES);
      } finally {
        if (mounted) setLoadingCategories(false);
      }
    };
    fetchCategories();
    return () => { mounted = false; };
  }, []);

  const setOptionText = (qId, optId, text) => setQuestions(qs => qs.map(q => q.id === qId ? { ...q, options: q.options.map(o => o.id === optId ? { ...o, text } : o) } : q));

  const handleQuestionImage = (qId, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateQuestion(qId, { image: reader.result });
    reader.readAsDataURL(file);
  };

  const setCorrectIndex = (qId, idx) => updateQuestion(qId, { correctIndex: idx });

  return (
    <div className="quiz-create-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Criar Quiz</h1>
        <div>
          <button className="btn-secondary" onClick={onBack}>Voltar</button>
        </div>
      </div>

      <div className="registration-form-quiz">
        <form onSubmit={handleSubmit}>
          <div className="quiz-top-row" style={{display:'flex', gap:12}}>
              <div style={{flex:1}}>
              <label>Categoria</label>
              <select value={category} onChange={e => setCategory(e.target.value)}>
                {(categories || CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}
                <option key="__new__" value={NEW_CATEGORY_LABEL}>{NEW_CATEGORY_LABEL}</option>
              </select>
              {category === NEW_CATEGORY_LABEL && (
                <div style={{marginTop:8}}>
                  <input value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="Nome da nova categoria" />
                </div>
              )}
            </div>
            <div style={{flex:2}}>
              <label>Título</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título do quiz" required />
            </div>
              <div style={{flex:2}}>
                <label>Resumo (apresentado antes de iniciar)</label>
                <textarea value={resume} onChange={e => setResume(e.target.value)} placeholder="Breve descrição do quiz, exibida na tela de início" style={{width:'85%', minHeight:80, padding:8, borderRadius:6, border:'1px solid #dfeaf6'}} />
              </div>
            <div style={{flex:1}}>
              <label>Imagem (opcional)</label>
                <UploadCard id="quiz-image-input" preview={image} onFileChange={f => { if (!f) return; const reader = new FileReader(); reader.onload = () => setImage(reader.result); reader.readAsDataURL(f); }} onClear={() => setImage(null)} size="small" />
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
                          // add existing question to list (shallow copy)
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
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                  <strong className="token-primary">Questão {idx+1}</strong>
                  <div>
                    <button type="button" className="btn-secondary" onClick={() => removeQuestion(q.id)} disabled={questions.length === 1}>Remover</button>
                  </div>
                </div>

                <div style={{marginTop:10}}>
                  <textarea placeholder="Texto da questão" value={q.text} onChange={e => updateQuestion(q.id, { text: e.target.value })} style={{width:'97%', minHeight:80, padding:10, borderRadius:6, border:'1px solid #dfeaf6'}} />
                </div>

                <div style={{marginTop:10}}>
                  <label>Imagem da questão (opcional)</label>
                  <UploadCard id={`qimg-${q.id}`} preview={q.image} onFileChange={file => handleQuestionImage(q.id, file)} onClear={() => updateQuestion(q.id, { image: null })} size="small" />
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
            <button type="submit" className="btn-primary">Salvar quiz</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuizCreateSection;
