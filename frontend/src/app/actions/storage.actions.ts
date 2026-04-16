'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Faz o upload de uma imagem (Base64 ou Buffer) para um bucket do Supabase
 */
export async function uploadImage(
  base64Data: string, 
  bucket: string = 'checklists',
  path: string = 'inspecoes'
) {
  const supabase = createSupabaseServerClient();
  
  try {
    // 1. Validar se é uma string base64 válida
    if (!base64Data || !base64Data.includes('base64,')) {
      console.error('Upload falhou: Base64 inválido ou vazio');
      return { success: false, error: 'Formato de imagem inválido ou vazio' };
    }

    // 2. Extrair os dados binários do Base64
    const parts = base64Data.split('base64,');
    if (parts.length < 2) {
      return { success: false, error: 'Dados da imagem corrompidos' };
    }
    const base64Content = parts[1];
    const buffer = Buffer.from(base64Content, 'base64');
    
    // Validar tamanho (opcional, já que o next.config limita, mas bom para log)
    const sizeInMb = buffer.length / (1024 * 1024);
    if (sizeInMb > 10) {
      console.warn(`Tentativa de upload de imagem grande: ${sizeInMb.toFixed(2)}MB`);
    }

    // 3. Gerar nome de arquivo único
    const fileName = `${path}/${uuidv4()}.jpg`;

    // 4. Upload para o Supabase Storage
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, buffer, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error(`Erro Storage (${bucket}/${fileName}):`, error);
      return { success: false, error: `Falha no Storage: ${error.message}` };
    }

    // 5. Obter a URL Pública
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return { success: true, url: publicUrl, path: data.path };
  } catch (error: any) {
    console.error('Erro crítico no uploadImage:', error);
    return { success: false, error: error.message || 'Erro desconhecido no servidor' };
  }
}
