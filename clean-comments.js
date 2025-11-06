const fs = require('fs');
const path = require('path');

// Padrões de comentários para remover (apenas os relacionados à responsividade)
const commentPatterns = [
  /\/\/ \d+(\.\d+)?% da (largura|altura)/g,
  /\/\/ Responsivo entre \d+px e \d+(\.\d+)?% da (largura|altura)/g,
  /\/\/ Mínimo \d+px ou \d+(\.\d+)?% da (altura|largura)/g,
  /\/\/ Z-index (alto|ainda maior) para ficar acima de tudo/g,
  /\/\/ Padding fixo maior para área de toque/g,
  /\/\/ Ajuste para compensar o padding extra/g,
  /\/\/ Proporcional ao fontSize/g,
  /\/\/ \d+% de (espaço|margem) (abaixo|acima|na parte)/g,
  /\/\/ \d+% da (altura|largura) para (dar|garantir)/g,
  /\/\/ \d+% da (altura|largura) \([^)]+\)/g,
  /\/\/ (Espaço|Largura) para o header/g,
  /\/\/ \d+% de espaço na parte inferior para garantir que apareça/g,
  /\/\/ Largura total/g,
  /\/\/ \d+% da (altura|largura) entre elementos/g,
  /\/\/ Centraliza (verticalmente|horizontalmente)/g,
  /\/\/ \(corrigido de \d+(\.\d+)?\)/g
];

function cleanComments(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let cleaned = false;
    
    // Remove cada padrão de comentário
    commentPatterns.forEach(pattern => {
      const before = content;
      content = content.replace(pattern, '');
      if (before !== content) {
        cleaned = true;
      }
    });
    
    if (cleaned) {
      fs.writeFileSync(filePath, content);
      console.log(`✓ Comentários limpos em: ${path.basename(filePath)}`);
    } else {
      console.log(`- Nenhum comentário para remover em: ${path.basename(filePath)}`);
    }
  } catch (error) {
    console.error(`Erro ao processar ${filePath}:`, error.message);
  }
}

// Lista de arquivos para limpar
const files = [
  'c:\\Users\\roger\\cirurg.ia\\frontend-mobile\\app\\screens\\CadastroScreen.tsx',
  'c:\\Users\\roger\\cirurg.ia\\frontend-mobile\\app\\screens\\LoginScreen.tsx',
  'c:\\Users\\roger\\cirurg.ia\\frontend-mobile\\app\\screens\\RecuperarSenhaScreen.tsx'
];

console.log('Iniciando limpeza de comentários...\n');

files.forEach(file => {
  if (fs.existsSync(file)) {
    cleanComments(file);
  } else {
    console.log(`! Arquivo não encontrado: ${path.basename(file)}`);
  }
});

console.log('\nLimpeza concluída!');