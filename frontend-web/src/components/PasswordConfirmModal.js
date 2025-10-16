import React, { useState } from 'react';
import Modal from './Modal';
import { FiEye, FiEyeOff, FiLock } from 'react-icons/fi';

const PasswordConfirmModal = ({ open, isOpen, onClose, onConfirm, loading, error, message, illustration, title = 'Confirme sua senha', primaryLabel = 'Confirmar' }) => {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(password);
    setPassword('');
  };

  return (
    <Modal open={open || isOpen} onClose={onClose}>
      <form className="modal-form" onSubmit={handleSubmit}>
        <div className="modal-illustration">
          {illustration ? (
            <img src={illustration} alt="Ilustração" />
          ) : (
            <div className="modal-illustration-placeholder">!</div>
          )}
        </div>

  <h2>{title}</h2>
        {message && <p className="modal-message">{message}</p>}

        <div className="modal-input">
          <FiLock className="input-icon" />
          <input
            type={show ? 'text' : 'password'}
            placeholder="Senha"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoFocus
          />
          <button type="button" onClick={() => setShow(s => !s)} style={{background:'none',border:'none',cursor:'pointer'}} aria-label="toggle">
            {show ? <FiEyeOff /> : <FiEye />}
          </button>
        </div>

        {error && <div className="modal-error">{error}</div>}

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={loading || !password}>{loading ? 'Verificando...' : primaryLabel}</button>
        </div>
      </form>
    </Modal>
  );
};

export default PasswordConfirmModal;