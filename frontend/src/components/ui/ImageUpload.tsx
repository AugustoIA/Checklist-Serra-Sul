import React from 'react';
import { useImageUpload } from '@/hooks/useImageUpload';
import { Camera, X } from 'lucide-react';

interface ImageUploadProps {
  label?: string;
  onImageCaptured?: (file: File) => void;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ label = 'Anexar Foto', onImageCaptured }) => {
  const { previewUrl, file, handleImageSelect, clearImage } = useImageUpload();

  React.useEffect(() => {
    if (file && onImageCaptured) onImageCaptured(file);
  }, [file, onImageCaptured]);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      
      {!previewUrl ? (
        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <Camera className="w-8 h-8 mb-2 text-slate-400" />
            <p className="text-sm text-slate-500 font-medium">Toque para abrir a câmera</p>
          </div>
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageSelect} />
        </label>
      ) : (
        <div className="relative w-full h-48 rounded-lg overflow-hidden border border-slate-200 group">
          <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
          <button 
            type="button" 
            onClick={clearImage}
            className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full hover:bg-red-50 text-red-500 shadow-sm transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
