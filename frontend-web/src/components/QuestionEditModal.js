import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import resolveImageUrl from '../utils/resolveImageUrl';

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const QuestionEditModal = ({ open, questionId, onClose, onSaved }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const [text, setText] = useState('');
  const [basePoints, setBasePoints] = useState(1);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [answers, setAnswers] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function fetchQuestion() {
      // only fetch when editing an existing question
      if (!questionId || !open) return;
      setLoading(true); setError(null);
      try {
        const token = localStorage.getItem('userToken');
        const res = await axios.get(`${API_BASE_URL}/questions/${questionId}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!mounted) return;
        const q = res.data;
        setText(q.text || '');
        setBasePoints(q.base_points || 1);
        setPhotoUrl(q.photo || null);
        setAnswers((q.answers || []).map(a => ({ id: a.id, text: a.text, is_correct: !!a.is_correct })));
      } catch (err) {
        console.error('Erro ao buscar questão:', err.response ? err.response.data : err.message);
        setError('Falha ao carregar a questão');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchQuestion();
    return () => { mounted = false; };
  }, [questionId, open]);

  const onSelectPhoto = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    setPhotoFile(f);
    const url = URL.createObjectURL(f);
    setPhotoUrl(url);
  };

  const addAnswer = () => {
    setAnswers(prev => ([...prev, { id: null, text: '', is_correct: false }]));
  };

  const removeAnswer = (idx) => {
    setAnswers(prev => prev.filter((_, i) => i !== idx));
  };

  const setAnswerText = (idx, val) => {
    setAnswers(prev => prev.map((a,i) => i===idx ? { ...a, text: val } : a));
  };

  const markCorrect = (idx) => {
    setAnswers(prev => prev.map((a,i) => ({ ...a, is_correct: i===idx })));
  };

  const handleSave = async () => {
    setError(null);
    // validation: at least one answer and exactly one correct
    if (!text || text.trim().length === 0) { setError('Texto da questão é obrigatório'); return; }
    if (answers.length === 0) { setError('Adicione pelo menos uma alternativa'); return; }
    const correctCount = answers.filter(a => a.is_correct).length;
    if (correctCount !== 1) { setError('Deve existir exatamente UMA alternativa correta'); return; }

    setSaving(true);
    try {
      const token = localStorage.getItem('userToken');
      let imageData = null;
      if (photoFile) {
        imageData = await fileToDataUrl(photoFile);
      }

      const payload = {
        text: text,
        base_points: basePoints,
        // only send image if new one selected
        ...(imageData ? { image: imageData } : {}),
        answers: answers.map((a, i) => ({ id: a.id, text: a.text, is_correct: !!a.is_correct, display_order: i }))
      };

      if (questionId) {
        await axios.put(`${API_BASE_URL}/questions/${questionId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        // create new question
        const res = await axios.post(`${API_BASE_URL}/questions/`, payload, { headers: { Authorization: `Bearer ${token}` } });
        // if parent caller wants the new id, we can return it via onSaved
        if (onSaved) onSaved(res.data);
        onClose();
        setSaving(false);
        return;
      }
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error('Erro ao salvar questão:', err.response ? err.response.data : err.message);
      setError((err.response && err.response.data && err.response.data.detail) ? err.response.data.detail : 'Falha ao salvar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={loading ? 'Carregando...' : 'Editar Questão'}>
      <div className="modal-form">
        {error && <div className="modal-error">{error}</div>}
        <div>
          <label>Texto</label>
          <div className="modal-input">
            <input value={text} onChange={e => setText(e.target.value)} />
          </div>
        </div>

        <div>
          <label>Pontos base</label>
          <div className="modal-input">
            <input type="number" value={basePoints} onChange={e => setBasePoints(Number(e.target.value || 0))} />
          </div>
        </div>

        <div>
          <label>Imagem (opcional)</label>
          <div style={{display:'flex',gap:12,alignItems:'center'}}>
            <div style={{width:84,height:84,borderRadius:8,overflow:'hidden',background:'#fff',border:'1px solid #eee'}}>
              {photoUrl ? <img src={resolveImageUrl(photoUrl)} alt="preview" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : <div style={{padding:8}}>Sem imagem</div>}
            </div>
            <input type="file" accept="image/*" onChange={onSelectPhoto} />
          </div>
        </div>

        <div>
          <label>Alternativas</label>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {answers.map((a, idx) => (
              <div key={idx} style={{display:'flex',gap:8,alignItems:'center'}}>
                <input type="radio" name={`correct-${questionId}`} checked={!!a.is_correct} onChange={() => markCorrect(idx)} />
                <input style={{flex:1}} value={a.text} onChange={e => setAnswerText(idx, e.target.value)} />
                <button onClick={() => removeAnswer(idx)} className="btn-secondary" style={{marginLeft:8}}>Remover</button>
              </div>
            ))}
            <div>
              <button onClick={addAnswer} className="btn-primary">Adicionar Alternativa</button>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Cancelar</button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </div>
    </Modal>
  );
};

export default QuestionEditModal;
