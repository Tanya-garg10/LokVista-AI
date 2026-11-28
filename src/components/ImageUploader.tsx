import { useState, type ChangeEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export function ImageUploader({ value, onChange, label = 'Photo (Upload or HTTPS URL)' }: ImageUploaderProps) {
  const { apiFetch } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2.8 * 1024 * 1024) {
      setError('Image must be smaller than 2.8 MB.');
      return;
    }

    setUploading(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch<{ url: string }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      });
      onChange(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-[#57615A]">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Upload a file or paste https:// image URL"
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
        />
        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1B4332] text-[#1B4332] bg-white text-xs font-semibold hover:bg-[#F1ECE3] cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {error && <p className="text-xs text-[#991B1B]">{error}</p>}

      {value && (
        <div className="relative inline-block mt-1">
          <img
            src={value}
            alt="Uploaded preview"
            referrerPolicy="no-referrer"
            className="h-20 w-32 object-cover rounded-lg border border-[#E2DDD3]"
          />
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear photo"
            className="absolute -top-2 -right-2 p-1 rounded-full bg-white border border-[#E2DDD3] text-[#1A241E] hover:text-[#991B1B]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
