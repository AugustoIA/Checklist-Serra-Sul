# 🔧 Guia: Configuração do Google Apps Script

Siga este passo a passo para configurar a sincronização automática com Google Sheets.

---

## Passo 1: Criar Nova Planilha para Salvar os Checklists

1. Acesse [Google Sheets](https://sheets.google.com)
2. Clique em **"Em branco"** para criar uma nova planilha
3. Renomeie para: **"Checklists Serra Sul"**
4. Na primeira aba, renomeie para: **"Dados"**
5. **IMPORTANTE:** Copie o ID da planilha da URL:
   ```
   https://docs.google.com/spreadsheets/d/COPIE_ESTE_ID_AQUI/edit
   ```

---

## Passo 2: Criar o Google Apps Script

1. Na planilha criada, vá em **Extensões** → **Apps Script**
2. Apague todo o código existente
3. Cole o código abaixo:

```javascript
// Google Apps Script - Checklist Serra Sul
// Este script recebe dados do PWA e salva na planilha
// Suporta: Checklists (aba "Dados") e Ordens de Serviço (aba "Ordens de Serviço")

// Configuração
const SPREADSHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();
const SHEET_CHECKLIST = 'Dados';
const SHEET_OS = 'Ordens de Serviço';

// Função principal que recebe as requisições
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    let result;
    
    // Verifica o tipo de dados recebido
    if (data.type === 'OS') {
      result = saveOrdemServico(data);
    } else {
      result = saveChecklist(data);
    }
    
    return ContentService
      .createTextOutput(JSON.stringify({ success: true, id: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Função para permitir requisições GET (Dashboard)
function doGet(e) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    
    // Buscar Checklists
    const sheetChecklist = ss.getSheetByName(SHEET_CHECKLIST);
    let checklists = [];
    if (sheetChecklist && sheetChecklist.getLastRow() > 1) {
      const data = sheetChecklist.getRange(2, 1, sheetChecklist.getLastRow() - 1, sheetChecklist.getLastColumn()).getValues();
      const headers = sheetChecklist.getRange(1, 1, 1, sheetChecklist.getLastColumn()).getValues()[0];
      
      checklists = data.map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          const key = mapHeaderToKey(header);
          obj[key] = row[index];
        });
        return obj;
      });
    }
    
    // Buscar Ordens de Serviço
    const sheetOS = ss.getSheetByName(SHEET_OS);
    let ordensServico = [];
    if (sheetOS && sheetOS.getLastRow() > 1) {
      const data = sheetOS.getRange(2, 1, sheetOS.getLastRow() - 1, sheetOS.getLastColumn()).getValues();
      const headers = sheetOS.getRange(1, 1, 1, sheetOS.getLastColumn()).getValues()[0];
      
      ordensServico = data.map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          const key = mapHeaderToKeyOS(header);
          obj[key] = row[index];
        });
        return obj;
      });
    }
    
    return ContentService
      .createTextOutput(JSON.stringify({ 
        success: true,
        checklists: checklists,
        ordens_servico: ordensServico,
        timestamp: new Date().toISOString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Mapeia cabeçalhos da planilha para chaves do objeto Checklist (Insensível a acentos/maiúsculas)
function mapHeaderToKey(header) {
  const h = header.toString().toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, ""); // Remove acentos

  if (h === 'id') return 'id';
  if (h.includes('registro')) return 'dataRegistro';
  if (h.includes('local') || h.includes('complemento')) return 'complemento';
  if (h.includes('modelo') || h.includes('imovel')) return 'modelo';
  if (h.includes('empresa')) return 'empresa';
  if (h.includes('inspecao')) return 'dataInspecao';
  if (h.includes('observacao') || h.includes('obs')) return 'observacoes';
  if (h.includes('inspetor')) return 'nomeInspetor';
  if (h.includes('responsavel')) return 'nomeResponsavel';
  
  return header;
}

// Mapeia cabeçalhos da planilha para chaves do objeto OS
function mapHeaderToKeyOS(header) {
  const h = header.toString().toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, "");

  if (h.includes('nº os') || h.includes('numero')) return 'numeroOS';
  if (h.includes('registro')) return 'dataRegistro';
  if (h.includes('abertura')) return 'dataAbertura';
  if (h.includes('local') || h.includes('complemento')) return 'complemento';
  if (h.includes('vinculado') || h.includes('checklist')) return 'checklistVinculado';
  if (h.includes('executora')) return 'empresaExecutora';
  if (h.includes('prazo')) return 'prazoEstimado';
  if (h.includes('valor')) return 'valorOS';
  if (h.includes('status')) return 'statusOS';
  if (h.includes('epi')) return 'episNecessarios';
  if (h.includes('altura')) return 'trabalhoAltura';
  if (h.includes('seguranca')) return 'observacoesSeguranca';
  if (h.includes('escopo')) return 'descricaoEscopo';
  if (h.includes('conclusao')) return 'dataConclusao';
  
  return header;
}

// ===== CHECKLIST =====
function saveChecklist(data) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_CHECKLIST);
  
  // Criar aba se não existir
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_CHECKLIST);
  }
  
  // Se a planilha estiver vazia, criar cabeçalhos
  if (sheet.getLastRow() === 0) {
    createChecklistHeaders(sheet);
  }
  
  // Preparar dados para inserção
  const row = [
    data.id || '',
    new Date().toLocaleString('pt-BR'),
    data.complemento || '',
    data.modelo || '',
    data.empresa || '',
    data.dataInspecao || '',
    data.observacoes || '',
    data.nomeInspetor || '',
    data.nomeResponsavel || '',
    countCheckedItems(data.items),
    JSON.stringify(data.items),
    data.assinaturaInspetor ? 'SIM' : 'NÃO',
    data.assinaturaResponsavel ? 'SIM' : 'NÃO'
  ];
  
  sheet.appendRow(row);
  return data.id;
}

// ===== ORDEM DE SERVIÇO =====
function saveOrdemServico(data) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_OS);
  
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_OS);
  }
  
  if (sheet.getLastRow() === 0) {
    createOSHeaders(sheet);
  }
  
  const episTexto = data.episNecessarios ? (Array.isArray(data.episNecessarios) ? data.episNecessarios.join(', ') : data.episNecessarios) : '';
  const itensTexto = data.itensServico ? (Array.isArray(data.itensServico) ? data.itensServico.map(i => `${i.descricao} (${i.quantidade} ${i.unidade})`).join('; ') : data.itensServico) : '';
  
  const rowData = [
    data.numeroOS || '',                // A (1)
    new Date().toLocaleString('pt-BR'), // B (2)
    data.dataAbertura || '',            // C (3)
    data.complemento || '',             // D (4)
    data.checklistVinculado || '',      // E (5)
    data.empresaExecutora || '',        // F (6)
    data.prazoEstimado || '',           // G (7)
    data.valorOS || '',                 // H (8)
    data.statusOS || 'pendente',        // I (9)
    episTexto,                          // J (10)
    data.trabalhoAltura || '',          // K (11)
    data.observacoesSeguranca || '',    // L (12)
    data.descricaoEscopo || '',         // M (13)
    itensTexto,                         // N (14)
    data.executadoConforme || '',       // O (15)
    data.planejamentoOK || '',          // P (16)
    data.limpeza5S || '',               // Q (17)
    data.dataConclusao || '',           // R (18)
    data.nomeExecutantes || '',         // S (19)
    data.observacoesTecnicas || '',     // T (20)
    data.nomeSolicitante || '',         // U (21)
    data.nomeExecutante || '',          // V (22)
    data.assinaturaSolicitante ? 'SIM' : 'NÃO', // W (23)
    data.assinaturaExecutante ? 'SIM' : 'NÃO'   // X (24)
  ];
  
  // LOGICA DE BUSCA/ATUALIZAÇÃO
  const osNumber = String(data.numeroOS);
  const lastRow = sheet.getLastRow();
  let rowToUpdate = -1;
  
  if (lastRow > 1) {
    const osNumbers = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < osNumbers.length; i++) {
        if (String(osNumbers[i][0]) === osNumber) {
            rowToUpdate = i + 2; // +1 zero-index, +1 header
            break;
        }
    }
  }
  
  if (rowToUpdate !== -1) {
    // Atualiza linha existente
    sheet.getRange(rowToUpdate, 1, 1, rowData.length).setValues([rowData]);
    return "OS Atualizada: " + osNumber;
  } else {
    // Adiciona nova linha
    sheet.appendRow(rowData);
    return "OS Criada: " + osNumber;
  }
}

// Conta itens marcados
function countCheckedItems(items) {
  if (!items) return 0;
  return Object.values(items).filter(item => item.checked).length;
}

// Cria cabeçalhos para Checklist
function createChecklistHeaders(sheet) {
  const headers = [
    'ID',
    'Data/Hora Registro',
    'Localização',
    'Modelo',
    'Empresa',
    'Data Inspeção',
    'Observações',
    'Nome Inspetor',
    'Nome Responsável',
    'Total Itens',
    'Dados JSON',
    'Assin. Inspetor',
    'Assin. Responsável'
  ];
  
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  formatHeader(sheet, headers.length);
}

// Cria cabeçalhos para OS
function createOSHeaders(sheet) {
  const headers = [
    'Nº OS',
    'Data/Hora Registro',
    'Data Abertura',
    'Localização',
    'Checklist Vinculado',
    'Empresa Executora',
    'Prazo Estimado',
    'Valor (R$)',
    'Status',
    'EPIs Necessários',
    'Trabalho Altura',
    'Obs. Segurança',
    'Escopo',
    'Itens de Serviço',
    'Executado Conforme',
    'Planejamento OK',
    'Limpeza 5S',
    'Data Conclusão',
    'Executantes',
    'Obs. Técnicas',
    'Nome Solicitante',
    'Nome Executante',
    'Assin. Solicitante',
    'Assin. Executante'
  ];
  
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  formatHeader(sheet, headers.length);
  
  // Ajustar largura das colunas principais
  sheet.setColumnWidth(1, 120);  // Nº OS
  sheet.setColumnWidth(4, 200);  // Localização
  sheet.setColumnWidth(12, 300); // Escopo
  sheet.setColumnWidth(13, 400); // Itens
}

// Formata cabeçalho
function formatHeader(sheet, cols) {
  const headerRange = sheet.getRange(1, 1, 1, cols);
  headerRange.setBackground('#1a5a8a');
  headerRange.setFontColor('#ffffff');
  headerRange.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

// Função para testar manualmente
function testSaveOS() {
  const testData = {
    type: 'OS',
    numeroOS: '202601TEST',
    dataAbertura: '2026-01-27',
    complemento: 'Apartamento Teste 101',
    checklistVinculado: 'CK-123',
    empresaExecutora: 'Empresa Teste',
    prazoEstimado: '2026-02-15',
    valorOS: '1.500,00',
    episNecessarios: ['capacete', 'luvas'],
    trabalhoAltura: 'nao_aplica',
    descricaoEscopo: 'Teste de escopo',
    itensServico: [{ descricao: 'Pintura', quantidade: '50', unidade: 'm2' }],
    nomeSolicitante: 'João Teste',
    nomeExecutante: 'Maria Teste'
  };
  
  const result = saveOrdemServico(testData);
  Logger.log('OS salva com Nº: ' + result);
}
```

4. Clique em **Salvar** (Ctrl+S)
5. Dê um nome ao projeto: **"Checklist API"**

---

## Passo 3: Publicar como Web App

1. No Apps Script, clique em **Implantar** → **Nova implantação**
2. Clique no ícone de engrenagem ⚙️ e selecione **"App da Web"**
3. Configure:
   - **Descrição:** API Checklist Serra Sul
   - **Executar como:** Eu mesmo
   - **Quem pode acessar:** **Qualquer pessoa** ← IMPORTANTE!
4. Clique em **Implantar**
5. Autorize o acesso quando solicitado
6. **COPIE A URL DO WEB APP** - ela será algo como:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```

---

## Passo 4: Testar a API

1. Cole a URL do Web App no navegador
2. Você deve ver:
   ```json
   {"status":"online","message":"API Checklist Serra Sul funcionando!"}
   ```

---

## Passo 5: Configurar no PWA

Depois que você me passar a URL do Web App, eu vou atualizar o código da aplicação para enviar os dados automaticamente!

---

## 📋 Checklist de Configuração

- [ ] Criar planilha "Checklists Serra Sul"
- [ ] Copiar ID da planilha
- [ ] Criar Apps Script e colar o código
- [ ] Publicar como Web App
- [ ] Testar a URL
- [ ] Me enviar a URL do Web App

---

**Quando terminar, me envie a URL do Web App para eu configurar no código!** 🚀
