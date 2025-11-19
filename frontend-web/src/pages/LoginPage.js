import React, { useState } from 'react';
import Modal from '../components/Modal'; 
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './LoginPage.css';
import estetoscopio from '../assets/estetoscopio.png';
import { API_BASE_URL } from '../config';

import { FiMail, FiLock, FiEye, FiInfo } from 'react-icons/fi';
import { FaCheckCircle } from 'react-icons/fa';


const LoginPage = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(null);
  const [isForgotPassModalOpen, setIsForgotPassModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMatricula, setForgotMatricula] = useState('');
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactMatricula, setContactMatricula] = useState('');
  const [contactRole, setContactRole] = useState('estudante');
  const [isLoading, setIsLoading] = useState(false);

  const LOGIN_URL = `${API_BASE_URL}/login/`;

  // Função que lida com o envio do formulário
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);

    try {
      // 1. CHAMA O LOGIN
      const response = await axios.post(LOGIN_URL, {
        email: email,
        password: password,
      });

      if (response.data && response.data.access_token) {
        const token = response.data.access_token;
        localStorage.setItem('userToken', token);
        
        // 2. BUSCA OS DADOS DO USUÁRIO LOGADO (para checar a role)
        const userRes = await axios.get(`${API_BASE_URL}/users/me/`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // 3. VALIDA PERMISSÃO E REDIRECIONA (apenas quem tem acesso ao gerenciador)
        if (userRes.data && (userRes.data.role === 'super_admin' || userRes.data.role === 'prof_saude' || userRes.data.role === 'estagiario')) {
          onLoginSuccess(userRes.data);
          navigate('/dashboard');
        } else {
          setLoginError('Acesso permitido apenas para usuários com acesso ao gerenciador.');
          localStorage.removeItem('userToken'); // Limpa o token se não for admin
        }
      } else {
        setLoginError('Resposta inválida do servidor.');
      }
    } catch (error) {
      if (error.response) {
        if (error.response.status === 401) {
          setLoginError('Email ou senha inválidos. Tente novamente.');
        } else if (error.response.status === 404) {
          setLoginError('Erro de servidor: Endpoint de usuário não encontrado (404). Verifique a URL do backend.');
        } else {
           setLoginError(`Erro ${error.response.status}: Falha na autenticação.`);
        }
      } else {
        setLoginError('Ocorreu um erro na conexão. Verifique se o backend está online.');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  // O JSX do retorno permanece inalterado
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
              <button type="button" className="link-like" onClick={(e) => { e.preventDefault(); setIsForgotPassModalOpen(true); }}>
                <FiInfo className="info-icon" />
                Esqueci minha senha
              </button>
              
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
              <button type="button" className="link-like" onClick={(e) => { e.preventDefault(); setIsContactModalOpen(true); }}>
                Entre em contato com o desenvolvedor
              </button>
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
        <p>Informe sua matrícula e e-mail. Caso os dados estejam cadastrados, uma solicitação será aberta para um administrador.</p>
        <div className="input-group icon-input" style={{marginTop: '10px'}}>
            <input type="text" placeholder="Matrícula" value={forgotMatricula} onChange={e => setForgotMatricula(e.target.value)} style={{border: 'none', padding: '10px 0'}} />
        </div>
        <div className="input-group icon-input" style={{marginTop: '8px'}}>
            <FiMail className="input-icon" />
            <input type="email" placeholder="Seu e-mail" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} style={{border: 'none', padding: '10px 0'}} />
        </div>
        <button 
          className="login-button" 
          style={{marginTop: '15px'}}
          onClick={async () => {
            try {
              await axios.post(`${API_BASE_URL}/forgot-password/`, { matricula: forgotMatricula, email: forgotEmail });
              setIsForgotPassModalOpen(false);
              setForgotMatricula('');
              setForgotEmail('');
              // Exibe modal de sucesso com a mensagem padrão
              setIsSuccessModalOpen(true);
            } catch (err) {
              console.error('Erro ao solicitar recuperação:', err.response ? err.response.data : err.message);
              if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
              else alert('Falha ao enviar solicitação.');
            }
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
        <p>Preencha os dados abaixo para solicitar a criação de conta. Um administrador analisará e confirmará a solicitação.</p>
        <div className="input-group icon-input" style={{marginTop: '10px'}}>
            <input type="text" placeholder="Nome e Sobrenome" value={contactName} onChange={e => setContactName(e.target.value)} style={{border: 'none', padding: '10px 0'}} />
        </div>
        <div className="input-group icon-input" style={{marginTop: '8px'}}>
            <FiMail className="input-icon" />
            <input type="email" placeholder="Seu e-mail de contato" value={contactEmail} onChange={e => setContactEmail(e.target.value)} style={{border: 'none', padding: '10px 0'}} />
        </div>
        <div className="input-group icon-input" style={{marginTop: '8px'}}>
            <input type="text" placeholder="Matrícula" value={contactMatricula} onChange={e => setContactMatricula(e.target.value)} style={{border: 'none', padding: '10px 0'}} />
        </div>
        <div className="input-group" style={{marginTop: '8px'}}>
          <label style={{marginRight:8}}>Permissão</label>
          <select value={contactRole} onChange={e => setContactRole(e.target.value)} style={{padding:'6px 8px'}}>
            <option value="estudante">Estudante</option>
            <option value="prof_saude">Prof. da Saúde</option>
            <option value="estagiario">Estagiário</option>
          </select>
        </div>
        <button 
          className="login-button" 
          style={{marginTop: '15px'}}
          onClick={async () => {
            try {
              await axios.post(`${API_BASE_URL}/request-registration/`, { name: contactName, email: contactEmail, matricula: contactMatricula, role: contactRole });
              setIsContactModalOpen(false);
              setContactName('');
              setContactEmail('');
              setContactMatricula('');
              setContactRole('estudante');
              setIsSuccessModalOpen(true);
            } catch (err) {
              console.error('Erro ao solicitar acesso:', err.response ? err.response.data : err.message);
              if (err.response && err.response.status === 409) alert('Email ou matrícula já cadastrado.');
              else if (err.response && err.response.data && err.response.data.detail) alert(err.response.data.detail);
              else alert('Falha ao enviar solicitação.');
            }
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
          <FaCheckCircle size={50} className="success-icon" style={{marginBottom: '15px'}} />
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