import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './QuizCreateSection.css';

const CATEGORIES = ['Medicina', 'Odontologia', 'Enfermagem', 'Geral'];

const emptyOption = () => ({ id: Date.now() + Math.random(), text: '', image: null });
const emptyQuestion = () => ({ id: Date.now() + Math.random(), text: '', image: null, options: [emptyOption(), emptyOption()], correctIndex: 0 });

const QuizCreateSection = ({ onBack }) => {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [image, setImage] = useState(null);
  const [questions, setQuestions] = useState([emptyQuestion()]);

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
    const quiz = {
      category,
      title,
      image,
      questions: questions.map(q => ({
        text: q.text,
        image: q.image,
        options: q.options.map(o => ({ text: o.text })),
        correctIndex: q.correctIndex || 0
      }))
    };

    try {
      const token = localStorage.getItem('userToken');
      const res = await axios.post(`${API_BASE_URL}/quizzes/create`, quiz, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert(`Quiz criado com sucesso (id: ${res.data.id})`);
      // reset form
      setTitle('');
      setImage(null);
      setQuestions([emptyQuestion()]);
    } catch (err) {
      console.error('Erro ao criar quiz:', err.response ? err.response.data : err.message);
      if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
      else alert('Falha ao criar quiz. Veja console para detalhes.');
    }
  };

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
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{flex:2}}>
              <label>Título</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Título do quiz" required />
            </div>
            <div style={{flex:1}}>
              <label>Imagem (opcional)</label>
              <input type="file" accept="image/*" onChange={handleImageChange} />
              {image && <img src={image} alt="preview" className="preview-small" />}
            </div>
          </div>

          <div style={{marginTop:18}}>
            <h3 className="token-primary">Questões</h3>
            {questions.map((q, idx) => (
              <div key={q.id} className="question-card">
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
                  <input type="file" accept="image/*" onChange={e => handleQuestionImage(q.id, e.target.files[0])} />
                  {q.image && <img src={q.image} alt="qimg" className="preview-small" />}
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
            <button type="submit" className="btn-primary">Salvar Quiz (frontend apenas)</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuizCreateSection;
