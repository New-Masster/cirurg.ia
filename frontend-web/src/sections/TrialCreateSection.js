import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import resolveImageUrl from '../utils/resolveImageUrl';
import './QuizCreateSection.css';
import UploadCard from '../components/UploadCard';

const TrialCreateSection = ({ onBack, onCreated, onCreateQuiz }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Avaliacoes');
  const [resume, setResume] = useState('');
  const [image, setImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedQuizzes, setSelectedQuizzes] = useState([]);
  const [creating, setCreating] = useState(false);

  const handleImageChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(f);
  };

  useEffect(() => {
    let mounted = true;
    if (!searchQuery || searchQuery.trim() === '') { setSearchResults([]); return; }
    const tid = setTimeout(async () => {
      if (!mounted) return;
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/quizzes/search`, { params: { q: searchQuery }, headers: { Authorization: `Bearer ${token}` } });
        if (!mounted) return;
        setSearchResults(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error('Erro ao buscar quizzes:', err.response ? err.response.data : err.message);
        setSearchResults([]);
      }
    }, 300);
    return () => { mounted = false; clearTimeout(tid); };
  }, [searchQuery]);

  const addQuiz = (q) => {
    if (!q || !q.id) return;
    if (selectedQuizzes.find(s => s.id === q.id)) return;
    setSelectedQuizzes(s => [...s, q]);
  };

  const removeQuiz = (id) => setSelectedQuizzes(s => s.filter(q => q.id !== id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || name.trim() === '') { alert('Informe o nome da trilha'); return; }
    const payload = {
      name,
      category,
      resume,
      image,
      quizzes: selectedQuizzes.map(q => q.id),
      is_active: false
    };
    setCreating(true);
    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.post(`${API_BASE_URL}/trials/create`, payload, { headers: { Authorization: `Bearer ${token}` } });
      alert(`Trilha criada (id: ${res.data.id})`);
      if (onCreated) onCreated(res.data);
    } catch (err) {
      console.error('Erro ao criar trilha:', err.response ? err.response.data : err.message);
      alert('Falha ao criar trilha. Veja console para detalhes.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="quiz-create-section dashboard-users-card full-width-card">
      <div className="section-header-actions">
        <h1 className="section-title">Criar Trilha</h1>
        <div>
          {onBack && <button className="btn-secondary" onClick={onBack}>Voltar</button>}
          <button className="btn-primary" style={{marginLeft:8}} onClick={() => onCreateQuiz && onCreateQuiz()}>Criar Novo Quiz</button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="registration-form-quiz">
        <div style={{display:'flex', gap:12}}>
          <div style={{flex:2}}>
            <label>Nome</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Nome da trilha" required />
            <label style={{marginTop:8}}>Resumo</label>
            <textarea value={resume} onChange={e => setResume(e.target.value)} placeholder="Descrição da trilha" />
          </div>
          <div style={{flex:1}}>
            <label>Categoria</label>
            <input value={category} onChange={e => setCategory(e.target.value)} />
            <label style={{marginTop:8}}>Imagem (opcional)</label>
            <UploadCard id="trial-image-input" preview={image} onFileChange={f => { if (!f) return; const reader = new FileReader(); reader.onload = () => setImage(reader.result); reader.readAsDataURL(f); }} onClear={() => setImage(null)} size="small" />
          </div>
        </div>

        <div style={{marginTop:18}}>
          <h3 className="token-primary">Quizzes na trilha</h3>
          <div style={{display:'flex', gap:8, marginTop:8}}>
            <input placeholder="Buscar quizzes por título" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{flex:1, padding:8, borderRadius:6, border:'1px solid #e6eef7'}} />
            <div>
              <button type="button" className="btn-secondary" onClick={() => setSearchQuery('')}>Limpar</button>
            </div>
          </div>

          {searchResults && searchResults.length > 0 && (
            <div style={{marginTop:12}}>
              <strong>Resultados</strong>
              <div style={{display:'flex', flexDirection:'column', gap:8, marginTop:8}}>
                {searchResults.map(r => (
                  <div key={r.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:8, border:'1px solid #eef6ff', borderRadius:6}}>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:600}}>{r.title || r.name}</div>
                      <div style={{color:'#666', fontSize:12}}>Categoria: {r.category || '—'} • ID: {r.id}</div>
                    </div>
                    <div>
                      <button type="button" className="btn-primary" onClick={() => addQuiz(r)}>Adicionar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{marginTop:12}}>
            <strong>Selecionados</strong>
            <div style={{display:'flex', flexDirection:'column', gap:8, marginTop:8}}>
              {selectedQuizzes.length === 0 && <div>Nenhum quiz selecionado.</div>}
              {selectedQuizzes.map(s => (
                <div key={s.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:8, border:'1px solid #f0f6fb', borderRadius:6}}>
                  <div>{s.title || s.name}</div>
                  <div>
                    <button type="button" className="btn-secondary" onClick={() => removeQuiz(s.id)}>Remover</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="form-actions" style={{marginTop:18, display:'flex', justifyContent:'flex-end', gap:12}}>
            <button type="submit" className="btn-primary" disabled={creating}>{creating ? 'Criando...' : 'Criar Trilha'}</button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TrialCreateSection;
