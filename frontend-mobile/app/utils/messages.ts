const MESSAGES = {
  titles: {
    invalid: 'Atenção',
    success: 'Tudo certo.',
    connection: 'Falha de conexão',
    serverError: 'Erro no servidor',
    timeout: 'Tempo esgotado',
  },
  texts: {
    invalidEmail: 'Por favor, insira um e‑mail válido.',
    shortPassword: 'A senha deve ter ao menos 6 caracteres.',
    loginSuccess: 'Seu acesso foi confirmado.',
    savingApiSuccess: 'URL da API atualizada com sucesso.',
    saveApiError: 'Não foi possível salvar a URL da API. Verifique o valor informado.',
    unexpected: 'Ocorreu um erro inesperado. Tente novamente mais tarde.',
    networkGuidance: 'Verifique se o backend está em execução e se seu dispositivo/emulador consegue acessar o endereço configurado nas opções do app.',
  },
  buildConnectionMessage(api: string, errMsg?: string) {
    const tail = errMsg ? `Erro: ${errMsg}` : '';
    return `Não foi possível alcançar o servidor em ${api}. ${tail}\n${this.texts.networkGuidance}`;
  },
  buildServerDetail(status?: number, detail?: string) {
    if (status && status >= 500) return this.texts.unexpected;
    return detail || this.texts.unexpected;
  }
};

export default MESSAGES;
