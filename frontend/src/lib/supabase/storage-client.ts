import { createBrowserSupabaseClient } from './client';
import { v4 as uuidv4 } from 'uuid';

/**
 * Uploads a file directly from the browser to Supabase Storage.
 * This avoids sending large Base64 strings through Next.js Server Actions.
 */
export async function uploadFile(
  file: File,
  bucket: string = 'checklists',
  folder: string = 'inspecoes'
): Promise<{ success: boolean; url?: string; error?: string }> {
  const supabase = createBrowserSupabaseClient();
  
  try {
    // 1. Generate unique filename with path
    const extension = file.name.split('.').pop() || 'jpg';
    const fileName = `${folder}/${uuidv4()}.${extension}`;

    // 2. Direct upload to Supabase
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type
      });

    if (error) {
      console.error('[StorageClient] Upload failed:', error);
      return { success: false, error: error.message };
    }

    // 3. Get Public URL
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return { 
      success: true, 
      url: publicUrl 
    };
  } catch (err: any) {
    console.error('[StorageClient] Unexpected error:', err);
    return { success: false, error: err.message || 'Erro inesperado no upload' };
  }
}
