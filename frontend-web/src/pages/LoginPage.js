import React, { useState } from 'react'; // <--- Adicione o useState aqui
import Modal from '../components/Modal'; // <--- Importe o componente Modal
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './LoginPage.css';
import estetoscopio from '../assets/estetoscopio.png';

import { FiMail, FiLock, FiEye, FiInfo, FiUser } from 'react-icons/fi';
import { FaCheckCircle } from 'react-icons/fa'; // Ícone de sucesso

const LoginPage = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  // Novos estados para gerenciar os dados do formulário e possíveis erros
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(null);
  // Estados para modais
  const [isForgotPassModalOpen, setIsForgotPassModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const LOGIN_URL = 'http://192.168.0.21:8000/login/';

  // Função que lida com o envio do formulário
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);
    try {
      const response = await axios.post(LOGIN_URL, {
        email: email,
        password: password,
      });
      if (response.data && response.data.access_token) {
        localStorage.setItem('userToken', response.data.access_token);
        // Pequeno delay para garantir que o token está salvo
        setTimeout(async () => {
          const userRes = await axios.get('http://192.168.0.21:8000/users/me/', {
            headers: { Authorization: `Bearer ${response.data.access_token}` }
          });
          console.log('Dados do usuário:', userRes.data); // log para depuração
          if (userRes.data && (userRes.data.role === 'admin' || userRes.data.role === 'super_admin')) {
            onLoginSuccess(userRes.data);
            navigate('/dashboard');
          } else {
            setLoginError('Acesso permitido apenas para administradores.');
          }
          setIsLoading(false);
        }, 200); // 200ms de delay
      } else {
        setLoginError('Resposta inválida do servidor.');
        setIsLoading(false);
      }
    } catch (error) {
      if (error.response && error.response.status === 401) {
        setLoginError('Email ou senha inválidos. Tente novamente.');
      } else {
        setLoginError('Ocorreu um erro na conexão. Tente mais tarde.');
      }
      setIsLoading(false);
    }
  };
  
  return (
    <div className="login-container">
      {/* PAINEL ESQUERDO: ILUSTRAÇÃO */}
      <div className="login-left-panel">
        <img 
          src={estetoscopio} 
          alt="Ilustração de estetoscópio" 
          className="login-illustration" 
        />
      </div>

      {/* PAINEL DIREITO: FORMULÁRIO */}
      <div className="login-right-panel">
        <div className="login-form">
          <h2>Entrar</h2>
          <p>Lorem ipsum</p>

          <form onSubmit={handleLogin}>
            {/* Campo de E-mail */}
            <div className="input-group icon-input">
              <FiMail className="input-icon" />
              <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            {/* Campo de Senha */}
            <div className="input-group icon-input">
              <FiLock className="input-icon" />
              <input type="password" placeholder="Senha" value={password} onChange={e => setPassword(e.target.value)} required />
              <FiEye className="password-toggle-icon" /> {/* Ícone de Olho para mostrar/esconder senha */}
            </div>
            
            {/* Opções: Esqueci Minha Senha / Remember Me */}
            <div className="form-options">
              <a href="#" onClick={e => { e.preventDefault(); setIsForgotPassModalOpen(true); }}>
                <FiInfo className="info-icon" />
                Esqueci minha senha
              </a>
              
              <div className="remember-me-checkbox">
                <input type="checkbox" id="remember-me" className="custom-checkbox" />
                <label htmlFor="remember-me">Remember me</label>
              </div>
            </div>

            <button className="login-button" type="submit" disabled={isLoading}>{isLoading ? 'Entrando...' : 'Entrar'}</button>
            {loginError && (
              <div style={{ color: '#dc3545', marginTop: '16px', fontWeight: 'bold', textAlign: 'center' }}>{loginError}</div>
            )}

            {/* Link para Solicitar Acesso */}
            <p className="contact-developer">
              Não tem conta? 
              <a 
                href="#" 
                onClick={(e) => { e.preventDefault(); setIsContactModalOpen(true); }}
              >
                Entre em contato com o desenvolvedor
              </a>
            </p>
          </form>
        </div>
      </div>

      {/* ======================================================= */}
      {/* ==================== RENDERIZAÇÃO DOS MODAIS ==================== */}
      {/* ======================================================= */}

      {/* 1. Modal: Esqueci a Senha */}
      <Modal 
        isOpen={isForgotPassModalOpen} 
        onClose={() => setIsForgotPassModalOpen(false)}
        title="Recuperar Senha"
      >
        <p>Insira seu e-mail para que possamos enviar um link de recuperação.</p>
        <div className="input-group icon-input" style={{marginTop: '10px'}}>
            <FiMail className="input-icon" />
            <input type="email" placeholder="Seu e-mail" style={{border: 'none', padding: '10px 0'}} />
        </div>
        <button 
          className="login-button" 
          style={{marginTop: '15px'}} 
          onClick={() => {
            setIsForgotPassModalOpen(false); // Fecha o modal atual
            setIsSuccessModalOpen(true);    // Abre o modal de sucesso/confirmação
          }}
        >
          Enviar Solicitação
        </button>
      </Modal>

      {/* 2. Modal: Contato/Criação de Conta */}
      <Modal 
        isOpen={isContactModalOpen} 
        onClose={() => setIsContactModalOpen(false)}
        title="Solicitar Acesso (Criação de Conta)"
      >
        <p>Para solicitar acesso, envie seu e-mail. Um administrador analisará sua solicitação.</p>
        <div className="input-group icon-input" style={{marginTop: '10px'}}>
            <FiMail className="input-icon" />
            <input type="email" placeholder="Seu e-mail de contato" style={{border: 'none', padding: '10px 0'}} />
        </div>
        <button 
          className="login-button" 
          style={{marginTop: '15px'}}
          onClick={() => {
            setIsContactModalOpen(false); // Fecha o modal atual
            setIsSuccessModalOpen(true);  // Abre o modal de sucesso/confirmação
          }}
        >
          Enviar Solicitação
        </button>
      </Modal>
      
      {/* 3. Modal: Confirmação de Sucesso (para os dois casos) */}
      <Modal 
        isOpen={isSuccessModalOpen} 
        onClose={() => setIsSuccessModalOpen(false)}
        title="Solicitação Enviada"
      >
        <div style={{textAlign: 'center'}}>
          <FaCheckCircle size={50} color="#5398C5" style={{marginBottom: '15px'}} />
          <p style={{fontWeight: 'bold'}}>
            Sua solicitação foi registrada com sucesso!
          </p>
          <p style={{fontSize: '0.95rem', color: '#666'}}>
            Verifique sua caixa de entrada. Em breve você receberá as instruções para seguir ou a confirmação do administrador.
          </p>
          <button 
            className="login-button" 
            style={{marginTop: '20px'}}
            onClick={() => setIsSuccessModalOpen(false)}
          >
            Entendi
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default LoginPage;