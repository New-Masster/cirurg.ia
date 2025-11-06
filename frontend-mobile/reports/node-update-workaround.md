# Correções aplicadas e workaround após atualização do Node

Data: 16 de outubro de 2025
Branch base: feature/camera-navigation-screens

Resumo:

- Problema inicial: Após atualização do Node no ambiente de desenvolvimento, o Metro bundler e a resolução de módulos do projeto passaram a falhar em localizar alguns módulos e assets, além de avisos gerados pelo expo-router devido a arquivos duplicados nas pastas `app/` e `components/`.

Ações realizadas:

1. Remoção e reorganização de arquivos
   - Movi utilitários, hooks e componentes não-rotas para `src/` e removi duplicatas sob `app/` e `components/` que estavam sendo interpretadas como rotas.
   - Arquivos removidos: duplicatas em `components/` e `hooks/`, além de `app/constants/theme.ts`, `app/store/authStore.ts` e `app/types/routes.ts` (substituídos por `src/*`).

2. Correções de imports
   - Corrigi imports de assets (ex.: `react-logo.png` e `partial-react-logo.png`) para caminhos relativos que Metro resolve corretamente.
   - Padronizei imports nos arquivos `app/*` para referenciar `src/*` onde apropriado.

3. Tipos e tema
   - Padronizei e exportei compatibilidade para tema (`colors`, `Colors`, `Fonts`) em `src/constants/theme.ts`.
   - Ajustei `Collapsible` para aceitar prop `title`.

4. Navegação
   - Adicionei um wrapper `app/Login.tsx` e um helper `useAppNavigation` para unificar expo-router e React Navigation.

5. Camera e reanimated
   - Bloqueei captura até a câmera estar pronta (`cameraReady` guard).
   - Adicionei `babel.config.js` com plugin `react-native-reanimated/plugin`.

Workaround aplicado (contexto Node)

- Observação: Algumas falhas ocorreram porque a atualização do Node mudou comportamento de resolução/caching do Metro e do TypeScript no VSCode. Como contorno imediato:
  - Removi arquivos duplicados que causavam conflitos na resolução (evitando que o bundler interpretasse arquivos utilitários como rotas).
  - Limpei cache do Expo/Metro (`npx expo start --clear`) e removi `.expo/types` e `.expo/web` para forçar regeneração.

Resultado:

- Metro bundler agora executa e faz bundle com sucesso. Warnings do expo-router referentes a arquivos duplicados foram eliminados.
- Corrigi erros TS 2307 relacionados a imports quebrados em `app/Login.tsx` e `app/utils/navigation.tsx`.

Observações futuras:

- Recomendo rodar `tsc --noEmit` e `npm run lint` para validar o projeto em CI.
- Confirmar fontes custom e assets em dispositivos reais.

---
Commit associado e branch: será criado agora (branch `chore/node-update-workaround`).
