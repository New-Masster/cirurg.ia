// Centraliza a URL base da API para o app mobile.
// Este módulo exporta um objeto que resolve para a URL atual em runtime.
// Ele lê `global.API_URL` quando convertido para string e permite set/get dinâmicos.
import { Platform } from 'react-native';

// DEFAULT_API_URL: edite este valor no código para apontar para seu backend local
// quando estiver testando com Expo em dispositivo físico. Por exemplo:
//  - http://192.168.1.46:8000
//  - http://10.0.2.2:8000 (android emulator)
// Ajuste rápido: apontar para o IP do seu PC na rede local (substitua se necessário)
// Usamos a porta 8000 (backend em desenvolvimento rodando em uvicorn --port 8000)
// Atualizado para o backend no IP da rede local usado no repositório.
// Se o seu backend estiver em outro host, substitua aqui ou use `API.set(url)` em runtime.
const DEFAULT_API_URL = 'http://192.168.1.46:8000';

// Por padrão usamos o valor definido acima. Se você quiser usar o comportamento
// anterior (10.0.2.2 para Android / localhost para iOS), substitua DEFAULT_API_URL
// pelo host que preferir.
const defaultHost = DEFAULT_API_URL;

const API = {
	get() {
		return (global as any).API_URL || defaultHost;
	},
	set(url: string) {
		try {
			(global as any).API_URL = url;
		} catch (e) {
			// ignore
		}
	},
	toString() {
		return this.get();
	},
};

export default API;
