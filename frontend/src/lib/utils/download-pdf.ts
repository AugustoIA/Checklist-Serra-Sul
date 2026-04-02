import type { jsPDF } from 'jspdf';

/**
 * 💡 Função utilitária centralizada para disparar o download de PDFs
 * Versão Final (v6 - 2026): Retorno à simplicidade nativa.
 * O método doc.save() é a forma mais robusta e compatível de forçar o nome do arquivo,
 * abstraindo as complexidades de Blobs e links temporários que o navegador pode ignorar.
 */
export const triggerPDFDownload = (doc: jsPDF, fileName: string) => {
  // 1. Sanitização Ultra-Segura (Apenas Alfanuméricos, Traços e Sublinhados)
  const baseName = fileName.replace(/\.[^/.]+$/, ""); 
  const cleanName = baseName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-zA-Z0-9_-]/g, '_')   // Substitui qualquer coisa estranha por _
    .replace(/_{2,}/g, '_')             // Evita múltiplos ____
    .trim();

  const finalFileName = `${cleanName || 'Documento_Serra_Sul'}.pdf`;

  // TELEMETRIA PARA AUDITORIA (Verificar no Console F12)
  console.log(`%c[PDF_ENGINE] v6.0 Native Save - Saving as: ${finalFileName}`, "color: #d4af37; font-weight: bold; background: #1e293b; padding: 4px 8px; border-radius: 4px;");

  try {
    // 2. Metadados Internos (Ajuda o SO a reconhecer o arquivo)
    if (doc.setProperties) {
      doc.setProperties({
        title: finalFileName,
        subject: 'Relatório Serra Sul Engenharia',
        author: 'Serra Sul System',
        creator: 'jsPDF Official Engine'
      });
    }

    // 3. DISPARO NATIVO
    // jsPDF.save() internamente gerencia a criação do Blob e o disparo do download
    // de forma síncrona ou via FileSaver, garantindo a melhor compatibilidade possível.
    doc.save(finalFileName);
    
    console.log(`%c[PDF_ENGINE] Success: Download dispatched for ${finalFileName}`, "color: #10b981; font-weight: bold;");

  } catch (error) {
    console.error('[PDF_ENGINE] Erro no salvamento nativo. Tentando fallback...', error);
    
    // Fallback de emergência (Link manual simplificado)
    try {
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = finalFileName;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        document.body.removeChild(link);
      }, 1000);
    } catch (fallbackError) {
      console.error('[PDF_ENGINE] Falha total no sistema de download.', fallbackError);
      alert('Não foi possível baixar o arquivo. Por favor, verifique se o navegador está bloqueando downloads automáticos.');
    }
  }
};
