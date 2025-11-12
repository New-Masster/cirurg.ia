from docx import Document
import sys


def build_document():
    doc = Document()
    doc.add_heading('Run instructions - Cirurg.ia', level=1)

    doc.add_heading('Resumo do que foi instalado/execuções', level=2)

    doc.add_heading('Backend (Python)', level=3)
    doc.add_paragraph(
        '- Criação e ativação de venv: python -m venv .venv  e  .\\.venv\\Scripts\\Activate.ps1'
    )
    doc.add_paragraph('- Instalação de dependências: pip install -r backend\\requirements.txt')
    doc.add_paragraph('- Dependências adicionais adicionadas: passlib, python-jose[cryptography], python-multipart')
    doc.add_paragraph('- Comando para iniciar: .\\.venv\\Scripts\\python -m uvicorn backend.main:app --reload --port 8000')
    doc.add_paragraph('- Notas: variáveis no backend/.env (DB_URL, SECRET_KEY, ALGORITHM). Pydantic emite aviso sobre orm_mode → from_attributes.')

    doc.add_heading('Frontend Web (React)', level=3)
    doc.add_paragraph('- Instalar deps: npm --prefix frontend-web install')
    doc.add_paragraph("- Iniciar: npm --prefix frontend-web start\n  (use REACT_APP_API_BASE_URL=http://127.0.0.1:8000 para apontar a API local)")
    doc.add_paragraph('- O API base padrão está em frontend-web/src/config.js (atualmente http://172.16.208.249:8000)')
    doc.add_paragraph('- Observação: instalação reportou 9 vulnerabilidades; recomenda-se auditoria posterior.')

    doc.add_heading('Frontend Mobile (Expo)', level=3)
    doc.add_paragraph('- Instalar deps: npm --prefix frontend-mobile install')
    doc.add_paragraph('- Iniciar Expo: npx expo start --cwd frontend-mobile  (ou npm --prefix frontend-mobile start)')
    doc.add_paragraph('- Teste: emulador Android/iOS ou Expo Go (certifique-se que o dispositivo pode acessar a API; use IP da máquina se necessário)')

    doc.add_heading('Comandos reproduzíveis (PowerShell)', level=2)
    doc.add_paragraph('1) Backend:')
    doc.add_paragraph('''python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r backend\\requirements.txt
.\\.venv\\Scripts\\python -m uvicorn backend.main:app --reload --port 8000''')

    doc.add_paragraph('2) Frontend Web:')
    doc.add_paragraph('''npm --prefix frontend-web install
$env:REACT_APP_API_BASE_URL='http://127.0.0.1:8000'
npm --prefix frontend-web start''')

    doc.add_paragraph('3) Frontend Mobile (Expo):')
    doc.add_paragraph('''npm --prefix frontend-mobile install
npx expo start --cwd frontend-mobile''')

    doc.add_heading('Recomendações', level=2)
    doc.add_paragraph('- Não deixar credenciais em arquivos versionados; usar variáveis de ambiente ou secret manager.')
    doc.add_paragraph('- Se não desejar instalar Postgres localmente, usar docker-compose com postgres container.')
    doc.add_paragraph('- Rodar npm audit e atualizar dependências do frontend para reduzir vulnerabilidades.')

    return doc


def main():
    if len(sys.argv) < 2:
        print('Usage: create_run_docx.py <output-path>')
        sys.exit(1)
    out_path = sys.argv[1]
    doc = build_document()
    doc.save(out_path)
    print(f'Wrote {out_path}')


if __name__ == '__main__':
    main()
