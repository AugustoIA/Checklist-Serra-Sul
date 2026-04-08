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
    if (!base64Data.includes('base64,')) {
      throw new Error('Formato de imagem inválido');
    }

    // 2. Extrair os dados binários do Base64
    const base64Content = base64Data.split('base64,')[1];
    const buffer = Buffer.from(base64Content, 'base64');
    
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
      console.error('Erro no upload Storage:', error);
      throw error;
    }

    // 5. Obter a URL Pública
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return { success: true, url: publicUrl, path: data.path };
  } catch (error: any) {
    console.error('Erro ao processar upload:', error);
    return { success: false, error: error.message };
  }
}
