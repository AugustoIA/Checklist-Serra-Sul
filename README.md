# Checklist de Obras - Serra Sul

Este projeto é uma Progressive Web App (PWA) para gerenciamento de checklists e ordens de serviço.

## 🚀 Como Deployar no Netlify

**IMPORTANTE:** Para instalar, use a pasta `dist` que foi gerada. Ela contém apenas os arquivos necessários para o site funcionar, sem arquivos de desenvolvimento.

1.  Acesse [Netlify Drop](https://app.netlify.com/drop).
2.  Arraste a pasta **`dist`** (que está dentro de `checklist-obras`) para a área de upload.
3.  O site estará online em segundos!

### Configurações Importantes

-   **HTTPS**: O Netlify força HTTPS automaticamente (necessário para o PWA funcionar).
-   **Cache**: O arquivo `netlify.toml` já está configurado para não fazer cache do `sw.js`, garantindo que atualizações cheguem rápido aos usuários.

## 📱 Instalação (PWA)

Ao acessar o site pelo celular (Android ou iOS):
1.  Clique no botão "Instalar" no banner que aparecer (Android).
2.  Ou vá em "Compartilhar" > "Adicionar à Tela de Início" (iOS).

## 🛠️ Desenvolvimento Local

Para testar localmente, você precisa de um servidor HTTP simples, pois PWAs não funcionam diretamente abrindo o arquivo `file://`.

Se tiver Python instalado:
```bash
python -m http.server
```
Ou use a extensão "Live Server" do VS Code.
