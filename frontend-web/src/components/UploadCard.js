import React, { useRef } from 'react';
import resolveImageUrl from '../utils/resolveImageUrl';
import publicarFotoIcon from '../assets/icons/publicar_foto.svg';
import './UploadCard.css';

const UploadCard = ({ id, preview, onFileChange, onClear, accept = 'image/*', title = 'Publicar foto', size = 'small' }) => {
  const inputRef = useRef(null);

  const handleClick = () => {
    if (inputRef.current) inputRef.current.click();
  };

  return (
    <div className={`upload-card upload-card--${size}`}>
      <input id={id} ref={inputRef} type="file" accept={accept} style={{ display: 'none' }} onChange={e => { const f = e.target.files && e.target.files[0]; if (onFileChange) onFileChange(f); }} />

      {preview ? (
        <div className="upload-card__preview" onClick={() => { if (onClear) onClear(); }} title="Remover foto">
          <img src={resolveImageUrl(preview)} alt="preview" />
        </div>
      ) : (
        <button type="button" className="upload-card__button" onClick={handleClick} title={title} aria-label={title}>
          <img src={publicarFotoIcon} alt={title} />
        </button>
      )}
    </div>
  );
};

export default UploadCard;
