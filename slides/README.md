Gerar HTML e PDF da apresentação

1) Abrir `slides/reveal.html` em um navegador (Chrome/Edge) — ele carrega `apresentacao.md` e renderiza os slides.

2) Para exportar para PDF no Windows (PowerShell) usando Chrome (instalado):

```powershell
# ajuste o caminho para o executável do Chrome se necessário
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless --disable-gpu --print-to-pdf="..\apresentacao.pdf" "$(Resolve-Path .\reveal.html)"
```

3) Alternativa com Node + Puppeteer (mais confiável para renderizar mídia):

```bash
# na pasta slides
npm init -y
npm install puppeteer
node export_pdf.js
```

4) Observações:
- Coloque o vídeo `slides/videos/demo_app.mp4` e os screenshots reais em `slides/images/` antes de gerar o PDF.
- Para manter qualidade das imagens, gere o PDF em tamanho A4 ou carta conforme necessário.
