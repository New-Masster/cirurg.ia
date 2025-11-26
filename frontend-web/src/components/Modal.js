import React, { useEffect, useRef } from 'react';
import './Modal.css';
import { FiX } from 'react-icons/fi';

const Modal = ({ isOpen, open, onClose, children, title }) => {
  const visible = Boolean(isOpen || open);
  const closeBtnRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!visible) return;

    // Foca no primeiro elemento interativo do modal para acessibilidade
    try {
      const container = contentRef.current;
      let focused = false;
      if (container) {
        const selector = 'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])';
        const first = container.querySelector(selector);
        if (first) {
          first.focus();
          focused = true;
        }
      }
      if (!focused) closeBtnRef.current?.focus();
    } catch (e) {}

    // Previne scroll do background enquanto modal está aberto
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Fecha modal ao pressionar ESC
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        try { onClose?.(); } catch (e) {}
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} ref={contentRef}>
        <div className="modal-header">
          {title && <h3>{title}</h3>}
          <button ref={closeBtnRef} className="modal-close-button" onClick={onClose} aria-label="Fechar modal">
            <FiX size={20} />
          </button>
        </div>
        
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;