'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';

// Server Action
export async function extractStructuredData(formData: FormData) {
  
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { success: false, error: 'Configuração da API Key ausente no servidor.' };
  }

  const file = formData.get('file') as File;
  if (!file) {
    return { success: false, error: 'Nenhum arquivo recebido.' };
  }

  const modelsToTry = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];
  let lastError = null;

  for (const modelName of modelsToTry) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: {
          temperature: 0.1, // Baixa temperatura para maior precisão em dados estruturados
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 2048,
        }
      });

      const buffer = await file.arrayBuffer();
      const base64Data = Buffer.from(buffer).toString('base64');

      const prompt = `
        Você é um Engenheiro de Dados Sênior especializado em auditoria de documentos de construção civil para a Serra Sul / Vale S.A.
        Sua missão é extrair dados de registros de imóveis, orçamentos ou checklists de campo com precisão absoluta.
        
        INSTRUÇÕES CRÍTICAS:
        1. Ignore cabeçalhos irrelevantes, foque nos dados brutos de imóveis e valores.
        2. Converta todos os valores monetários para o formato numérico puro (ex: 45000.50).
        3. Se encontrar múltiplos endereços ou itens, gere um registro para cada um no array "records".
        4. Retorne APENAS o JSON. Sem blocos de código Markdown (\`\`\`json).
        
        ESTRUTURA DO JSON:
        {
          "records": [
            {
              "complemento": "Ex: QUADRA 12 LOTE 05",
              "valor_estimado": 50000.00,
              "tipo_servico": "Manutenção Elétrica / Pintura / etc",
              "data_referencia": "YYYY-MM-DD",
              "empresa_executora": "Nome da Empresa",
              "status_documento": "Planejado | Em Execução | Concluído"
            }
          ],
          "summary": "Resumo executivo do documento (máx 200 caracteres)"
        }
      `;

      const result = await model.generateContent([
        { text: prompt },
        {
          inlineData: {
            data: base64Data,
            mimeType: file.type || 'application/pdf',
          },
        },
      ]);

      const response = await result.response;
      const text = response.text();
      
      // Limpeza robusta da resposta da IA
      const jsonString = text.replace(/```json|```/g, '').trim();
      let data;
      try {
        data = JSON.parse(jsonString);
      } catch (parseError) {
        console.error("Erro ao parsear JSON da IA:", text);
        continue; // Tenta o próximo modelo
      }

      return { success: true, data, modelUsed: modelName };
    } catch (error: any) {
      console.error(`Falha no Data Hub com ${modelName}:`, error.message);
      lastError = error;
      // Se for erro de quota ou sobrecarga, tenta o próximo modelo
      continue;
    }
  }

  return { success: false, error: `Erro na extração: ${lastError?.message}` };
}

export async function syncExtractedData(records: any[]) {
  'use server';
  
  const { createSupabaseServerClient } = await import('@/lib/supabase/server');
  const supabase = createSupabaseServerClient();
  
  const results = [];
  
  for (const record of records) {
    if (!record.complemento) continue;
    
    // 1. Try to find the property
    const { data: imovel } = await supabase
      .from('imoveis')
      .select('id, Complemento')
      .ilike('Complemento', `%${record.complemento}%`)
      .single();
      
    if (imovel) {
      // 2. Update metadata or status
      // In this system, we'll store AI-extracted planning/values in a metadata JSON or history
      // For now, let's update a hypothetical 'valor_investimento' if we can, or just log to history
      
      const { error: updateError } = await supabase
        .from('imoveis_historico')
        .insert([{
          imovel_id: imovel.id,
          tipo_evento: 'AI_IMPORT',
          valor_novo: record.valor_estimado?.toString(),
          descricao: `Importado via Data Hub IA: ${record.tipo_serviço || 'Planejamento'}. Ref: ${record.status_documento || 'N/A'}`,
          usuario_nome: 'Data Hub AI'
        }]);
        
      results.push({ 
        complemento: record.complemento, 
        matched: true, 
        success: !updateError 
      });
    } else {
      results.push({ 
        complemento: record.complemento, 
        matched: false, 
        success: false 
      });
    }
  }
  
  return { success: true, results };
}

/**
 * UNIVERSAL ANALYTICS ENGINE
 * Analyzes any JSON dataset and returns BI structure (KPIs + Charts)
 */
export async function generateUniversalAnalytics(jsonData: any[], userPrompt?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { success: false, error: 'API Key ausente.' };

  const modelsToTry = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];
  let lastError = null;

  for (const modelName of modelsToTry) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: { temperature: 0.2 }
      });

      // Truncate data if too large to fit in context (basic safety)
      const dataString = JSON.stringify(jsonData).slice(0, 35000);

      const prompt = `
        Você é o Chief Data Officer (CDO) da Serra Sul.
        Analise o conjunto de dados JSON abaixo e gere um Insight Estratégico em formato JSON.

        DADOS BRUTOS:
        ${dataString}

        CONTEXTO ADICIONAL / PERGUNTA:
        ${userPrompt || "Realize uma análise diagnóstica completa dos indicadores."}

        REQUISITOS DO JSON DE RETORNO (APENAS O JSON):
        {
          "title": "Título do Dashboard de Impacto",
          "description": "Análise sumária da situação atual",
          "kpis": [
            { "label": "Nome Curto", "value": "Valor (ex: R$ 50k ou 85%)", "trend": "up" | "down" | "neutral", "color": "emerald" | "rose" | "amber" | "indigo" }
          ],
          "charts": [
            {
              "type": "bar" | "line" | "pie" | "area",
              "title": "Tendência ou Distribuição",
              "data": [ { "name": "Eixo X", "value": 123 } ]
            }
          ],
          "insight": "Análise preditiva ou prescritiva baseada nos dados (máx 300 caracteres)."
        }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonString = text.replace(/```json|```/g, '').trim();
      let resultData;
      try {
        resultData = JSON.parse(jsonString);
      } catch (parseError) {
        console.error("Erro ao parsear Analytics da IA:", text);
        continue;
      }

      return { success: true, data: resultData, modelUsed: modelName };
    } catch (error: any) {
      console.error(`Falha com modelo ${modelName}:`, error.message);
      lastError = error;
      continue;
    }
  }

  return { success: false, error: `Não foi possível conectar com a IA: ${lastError?.message}` };
}
