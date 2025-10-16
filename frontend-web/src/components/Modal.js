import React from 'react';
import './Modal.css'; // Vamos criar este arquivo de CSS
import { FiX } from 'react-icons/fi'; // Ícone para fechar o modal

const Modal = ({ isOpen, open, onClose, children, title }) => {
  // Compatibilidade: alguns componentes usam `isOpen`, outros usam `open`.
  const visible = Boolean(isOpen || open);

  // Se o modal não estiver aberto, não renderiza nada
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
          <button className="modal-close-button" onClick={onClose}>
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