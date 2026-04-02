/**
 * GOOGLE APPS SCRIPT - VERSÃO DEFINITIVA COM SUPORTE JSONP
 * 
 * ABAS OFICIAIS:
 * 1. Endereços
 * 2. Ordens de Servico
 * 3. Checklists
 * 4. Finalizacoes
 * 5. Logs do Sistema
 * 
 * SUPORTE A JSONP PARA BYPASS DE CORS
 */

// ID da Planilha de Imóveis (Externo)
const ID_PLANILHA_IMOVEIS = "1z4MZba1FQRQrGrzPt-uY9tDndHUStNY4Ocsn79_WH9U";

function doGet(e) {
  var result = {
    success: true,
    enderecos: [],
    checklists: [],
    ordens_servico: [],
    finalizacoes: []
  };

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // 1. BUSCA ENDEREÇOS (Na planilha dedicada)
    try {
      if (ID_PLANILHA_IMOVEIS) {
        var ext = SpreadsheetApp.openById(ID_PLANILHA_IMOVEIS);
        result.enderecos = extrairDados(ext, "Endereços");
      }
    } catch (err) {
      result.enderecos = extrairDados(ss, "Endereços");
    }

    // 2. BUSCA DEMAIS DADOS (Na planilha do Script) - Tenta novos nomes, depois antigos
    result.checklists = extrairDados(ss, "Checklists") || extrairDados(ss, "checklists") || [];
    result.ordens_servico = extrairDados(ss, "Ordens de Servico") || extrairDados(ss, "ordens_servico") || [];
    result.finalizacoes = extrairDados(ss, "Finalizacoes") || extrairDados(ss, "finalizacoes") || [];

  } catch (err) {
    result.success = false;
    result.error = err.toString();
  }

  // SUPORTE A JSONP: Se callback foi passado, retorna como JavaScript
  var callback = e && e.parameter && e.parameter.callback;
  var jsonString = JSON.stringify(result);

  if (callback) {
    // JSONP response
    return ContentService.createTextOutput(callback + '(' + jsonString + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } else {
    // JSON normal
    return ContentService.createTextOutput(jsonString)
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var data = JSON.parse(e.postData.contents);
    var payload = data.payload;
    var type = data.type; // 'os', 'checklist', 'finalizacao', 'update_address'
    
    var sheetName = "";
    var idField = "id";

    // Mapeamento exato de abas conforme novo padrão
    if (type === 'os') {
      sheetName = "Ordens de Servico";
      idField = "Nº OS";
    } else if (type === 'checklist') {
      sheetName = "Checklists";
      idField = "id";
    } else if (type === 'finalizacao') {
      sheetName = "Finalizacoes";
      idField = "osNumber";
    } else if (type === 'update_address') {
      var ext = SpreadsheetApp.openById(ID_PLANILHA_IMOVEIS);
      return atualizarRegistro(ext, "Endereços", "Complemento", payload);
    }

    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
        // Tenta buscar pelo nome antigo se o novo não existir
        var altName = (type === 'os' ? 'ordens_servico' : (type === 'checklist' ? 'checklists' : 'finalizacoes'));
        sheet = ss.getSheetByName(altName);
    }
    
    if (!sheet) sheet = ss.insertSheet(sheetName);

    return atualizarOuCriar(sheet, idField, payload);

  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({success:false, error: err.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}

function atualizarOuCriar(sheet, idField, payload) {
  var idValue = payload[idField];
  var range = sheet.getDataRange();
  var values = range.getValues();
  var headers = values[0];
  var idCol = headers.indexOf(idField);
  
  if (sheet.getLastRow() === 0) {
    headers = Object.keys(payload);
    sheet.appendRow(headers);
    idCol = headers.indexOf(idField);
  }

  if (idCol !== -1 && idValue) {
    for (var i = 1; i < values.length; i++) {
      if (values[i][idCol].toString() === idValue.toString()) {
        var rowToUpdate = values[i];
        headers.forEach(function(h, idx) {
          if (payload[h] !== undefined) rowToUpdate[idx] = payload[h];
        });
        sheet.getRange(i + 1, 1, 1, headers.length).setValues([rowToUpdate]);
        return ContentService.createTextOutput(JSON.stringify({success:true, action: 'update'})).setMimeType(ContentService.MimeType.JSON);
      }
    }
  }

  var rowData = headers.map(function(h) { return payload[h] !== undefined ? payload[h] : ""; });
  sheet.appendRow(rowData);
  return ContentService.createTextOutput(JSON.stringify({success:true, action: 'create'})).setMimeType(ContentService.MimeType.JSON);
}

function atualizarRegistro(ss, sheetName, idField, payload) {
  var sheet = ss.getSheetByName(sheetName);
  var idValue = payload[idField];
  var range = sheet.getDataRange();
  var values = range.getValues();
  var headers = values[0];
  var idCol = headers.indexOf(idField);

  if (idCol !== -1 && idValue) {
    for (var i = 1; i < values.length; i++) {
      if (values[i][idCol].toString() === idValue.toString()) {
        var rowToUpdate = values[i];
        headers.forEach(function(h, idx) {
          if (payload[h] !== undefined) rowToUpdate[idx] = payload[h];
        });
        sheet.getRange(i + 1, 1, 1, headers.length).setValues([rowToUpdate]);
        return ContentService.createTextOutput(JSON.stringify({success:true, action: 'update_address'})).setMimeType(ContentService.MimeType.JSON);
      }
    }
  }
  return ContentService.createTextOutput(JSON.stringify({success:false, error: "Registro não encontrado"})).setMimeType(ContentService.MimeType.JSON);
}

function extrairDados(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) return null;
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  return values.slice(1).map(function(row) {
    var obj = {};
    headers.forEach(function(h, idx) { if (h) obj[h.toString().trim()] = row[idx]; });
    return obj;
  });
}
