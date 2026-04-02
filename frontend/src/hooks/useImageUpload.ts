import { useState, useCallback } from 'react';

export function useImageUpload() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setIsProcessing(true);
    setFile(selectedFile);

    // Cria instantaneamente o preview local para feedback ux impecável
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    setIsProcessing(false);
    
    // (Em uma aplicação real, compressão/canvas ou upload para Supabase bucket ocorreriam aqui)
  }, []);

  const clearImage = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFile(null);
  }, [previewUrl]);

  return { previewUrl, file, isProcessing, handleImageSelect, clearImage };
}
