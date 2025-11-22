import React, { useEffect, useRef } from 'react';
import './Modal.css'; // Vamos criar este arquivo de CSS
import { FiX } from 'react-icons/fi'; // Ícone para fechar o modal

const Modal = ({ isOpen, open, onClose, children, title }) => {
  // Compatibilidade: alguns componentes usam `isOpen`, outros usam `open`.
  const visible = Boolean(isOpen || open);
  const closeBtnRef = useRef(null);

  // Se o modal não estiver aberto, não renderiza nada
  useEffect(() => {
    if (!visible) return;
    // focus close button for accessibility
    try { closeBtnRef.current?.focus(); } catch (e) {}
    // prevent background scrolling while modal open
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // close on Escape key
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        // allow closing via ESC
        try { onClose?.(); } catch (e) {}
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    // O backdrop (fundo escuro) ocupa a tela toda
    <div className="modal-backdrop" onClick={onClose}>
      
      {/* O conteúdo do modal - usamos e.stopPropagation() para que 
          clicar no modal não feche o backdrop */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        
        {/* Cabeçalho com título e botão de fechar */}
        <div className="modal-header">
          {title && <h3>{title}</h3>}
          <button ref={closeBtnRef} className="modal-close-button" onClick={onClose} aria-label="Fechar modal">
            <FiX size={20} />
          </button>
        </div>
        
        {/* O corpo, onde vai o conteúdo específico (formulário, mensagem, etc.) */}
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;