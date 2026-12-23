import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { uploadStoreImage } from '../services/dataService';
import { isSafeImageUrl } from '../utils/security';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: 'products' | 'categories' | 'branding';
  placeholder?: string;
  helpText?: string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  folder,
  placeholder = 'https://... or upload an image',
  helpText,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  const previewUrl = isSafeImageUrl(value) ? value : '';

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadNote(null);
    setUploading(true);
    try {
      const result = await uploadStoreImage(file, folder);
      onChange(result.url);
      setUploadNote(
        result.mode === 'supabase'
          ? 'Uploaded to Supabase Storage'
          : 'Saved locally (preview mode)'
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-theme-muted">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 border border-theme-border bg-theme-surface px-2.5 py-1.5 text-[11px] font-semibold text-theme-text hover:bg-theme-surface-alt transition-colors cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setUploadNote(null);
                setUploadError(null);
              }}
              className="inline-flex items-center gap-1 border border-theme-border bg-theme-surface px-2 py-1.5 text-[11px] text-theme-muted hover:text-[#B53324] transition-colors cursor-pointer"
              aria-label={`Clear ${label}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3">
        <div className="h-16 w-16 shrink-0 border border-theme-border bg-theme-surface-alt overflow-hidden flex items-center justify-center">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5 text-theme-muted/60" />
          )}
        </div>
        <div className="flex-1 space-y-1">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setUploadError(null);
              setUploadNote(null);
            }}
            placeholder={placeholder}
            className="w-full border border-theme-border bg-theme-surface px-3 py-2 text-xs text-theme-text outline-none focus:border-theme-primary"
          />
          {uploadError && <p className="text-[11px] text-[#B53324]">{uploadError}</p>}
          {!uploadError && uploadNote && (
            <p className="text-[11px] text-[#1F6A4A]">{uploadNote}</p>
          )}
          {!uploadError && !uploadNote && helpText && (
            <p className="text-[11px] text-theme-muted">{helpText}</p>
          )}
        </div>
      </div>
    </div>
  );
}
