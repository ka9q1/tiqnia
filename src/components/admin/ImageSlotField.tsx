import React, { useEffect, useState } from 'react';
import { Check, FolderOpen, ImagePlus, Link2, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadMediaFile } from '../../lib/cmsRepository';
import type { AdminRole } from '../../types/cms';
import { SafeImage } from '../common/SafeImage';

interface ImageSlotFieldProps {
  labelAr: string;
  labelEn: string;
  value: string;
  onChange: (nextUrl: string) => void;
  onInstantSave?: (nextUrl: string) => Promise<void>;
  onMultiUpload?: (urls: string[]) => Promise<void> | void;
  multiple?: boolean;
  category?: string;
  actor: { email: string; role: AdminRole };
  notify: (msg: string, isError?: boolean) => void;
  hintAr?: string;
  hintEn?: string;
}

export const ImageSlotField: React.FC<ImageSlotFieldProps> = ({
  labelAr,
  labelEn,
  value,
  onChange,
  onInstantSave,
  onMultiUpload,
  multiple = false,
  category = 'site-slots',
  actor,
  notify,
  hintAr,
  hintEn,
}) => {
  const { lang, media } = useApp();
  const isRtl = lang === 'ar';
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [justApplied, setJustApplied] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreview) {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  const applySelectedUrl = async (nextUrl: string, sourceLabelAr: string, sourceLabelEn: string) => {
    onChange(nextUrl);
    if (onInstantSave) {
      await onInstantSave(nextUrl);
      setJustApplied(true);
      window.setTimeout(() => setJustApplied(false), 3200);
      notify(
        isRtl
          ? `${sourceLabelAr} وتم التحديث المباشر في الموقع فوراً.`
          : `${sourceLabelEn} and published live immediately.`
      );
    } else {
      setJustApplied(true);
      window.setTimeout(() => setJustApplied(false), 2600);
      notify(isRtl ? sourceLabelAr : sourceLabelEn);
    }
  };

  const processFiles = async (files: FileList | File[]) => {
    const fileList = Array.from(files).filter((f) => f && (f.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|gif)$/i.test(f.name)));
    if (fileList.length === 0) {
      notify(
        isRtl
          ? 'يرجى اختيار ملف صورة صالح (JPG, PNG, WebP, AVIF, GIF).'
          : 'Please select a valid image file (JPG, PNG, WebP, AVIF, GIF).',
        true
      );
      return;
    }

    setUploading(true);

    if (multiple && onMultiUpload && fileList.length >= 1) {
      const uploadedUrls: string[] = [];
      let failedCount = 0;

      for (let i = 0; i < fileList.length; i += 1) {
        const file = fileList[i];
        setUploadProgress(
          isRtl ? `جارٍ رفع ${i + 1} من ${fileList.length}...` : `Uploading ${i + 1} of ${fileList.length}...`
        );
        const res = await uploadMediaFile(
          file,
          category,
          isRtl ? `رفع مباشر من الاستوديو: ${labelAr}` : `Direct studio upload: ${labelEn}`,
          actor
        );
        if (res.ok && res.asset) {
          uploadedUrls.push(res.asset.url);
        } else {
          failedCount += 1;
        }
      }

      setUploading(false);
      setUploadProgress('');

      if (uploadedUrls.length > 0) {
        await onMultiUpload(uploadedUrls);
        setJustApplied(true);
        window.setTimeout(() => setJustApplied(false), 2800);
        notify(
          isRtl
            ? `تم رفع وإضافة ${uploadedUrls.length} صورة من الاستوديو بنجاح.${failedCount > 0 ? ` (تعذر رفع ${failedCount})` : ''}`
            : `Uploaded and added ${uploadedUrls.length} studio image(s).${failedCount > 0 ? ` (${failedCount} failed)` : ''}`
        );
      } else {
        notify(isRtl ? 'تعذر رفع الصور المختارة.' : 'Failed to upload selected images.', true);
      }
      return;
    }

    const file = fileList[0];
    const objectPreview = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectPreview;
    });
    setUploadProgress(isRtl ? 'جارٍ الرفع والمعالجة...' : 'Uploading & optimizing...');

    const res = await uploadMediaFile(
      file,
      category,
      isRtl ? `رفع مباشر من الاستوديو: ${labelAr}` : `Direct studio upload: ${labelEn}`,
      actor
    );

    setUploading(false);
    setUploadProgress('');

    if (!res.ok || !res.asset) {
      setLocalPreview(null);
      notify(res.error || (isRtl ? 'تعذر رفع الصورة.' : 'Image upload failed.'), true);
      return;
    }

    setLocalPreview(null);
    await applySelectedUrl(
      res.asset.url,
      'تم رفع الصورة من الاستوديو بنجاح',
      'Image uploaded from device'
    );
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await processFiles(files);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(e.dataTransfer.files);
    }
  };

  const previewSrc = localPreview || value;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragging) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-xl border p-4 space-y-3 transition-colors ${
        isDragging
          ? 'border-[#1D72E8] bg-[#EFF6FF] dark:bg-[#1D72E8]/15 ring-2 ring-[#1D72E8]/25'
          : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">{isRtl ? labelAr : labelEn}</p>
            {onInstantSave && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#E0F2FE] dark:bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-[#0369A1] dark:text-sky-300">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                <span>{isRtl ? 'تحديث لحظي مباشر' : 'Instant Live Sync'}</span>
              </span>
            )}
            {justApplied && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
                <span>{isRtl ? 'تم التطبيق' : 'Applied'}</span>
              </span>
            )}
          </div>
          {(hintAr || hintEn) && (
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">{isRtl ? hintAr : hintEn}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isRtl ? 'رابط مخصص' : 'Custom URL'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
        {!multiple && (
          <div className="relative h-24 w-full sm:w-40 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#040E1A]">
            <SafeImage
              src={previewSrc}
              alt={isRtl ? labelAr : labelEn}
              className={`h-full w-full object-cover transition-opacity ${uploading ? 'opacity-55' : 'opacity-100'}`}
            />
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#061322]/45">
                <Loader2 className="h-5 w-5 animate-spin text-white" />
              </div>
            )}
          </div>
        )}

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1D72E8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors min-h-[40px] shadow-sm">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : multiple ? (
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {uploading
                  ? uploadProgress || (isRtl ? 'جارٍ الرفع...' : 'Uploading...')
                  : multiple
                  ? isRtl
                    ? 'رفع صور مباشرة من الاستوديو'
                    : 'Upload Photos from Studio'
                  : isRtl
                  ? 'رفع من الاستوديو مباشرة'
                  : 'Upload from Studio'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple={multiple}
                className="sr-only"
                onChange={handleFilePick}
                disabled={uploading}
              />
            </label>

            <button
              type="button"
              onClick={() => setLibraryOpen(true)}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#1D72E8] hover:text-[#1D72E8] dark:hover:text-[#38BDF8] transition-colors min-h-[40px]"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'اختيار من المكتبة' : 'Media Library'}</span>
            </button>
          </div>

          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            {isDragging
              ? isRtl
                ? 'أفلت الصورة هنا لرفعها وتطبيقها فوراً...'
                : 'Drop image here to upload and apply immediately...'
              : isRtl
              ? 'اسحب وأفلت الصورة هنا أو اخترها من الاستوديو (حتى 12 ميجابايت — JPG, PNG, WebP).'
              : 'Drag & drop or pick directly from your device gallery (up to 12 MB — JPG, PNG, WebP).'}
          </p>
        </div>
      </div>

      {showUrlInput && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            dir="ltr"
            placeholder="https://... or /uploads/..."
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D72E8]"
          />
          {onInstantSave && (
            <button
              type="button"
              onClick={() => void applySelectedUrl(value, 'تم تحديث الرابط', 'Image URL updated')}
              className="rounded-lg bg-[#061322] dark:bg-[#1D72E8] hover:bg-[#0E2440] dark:hover:bg-[#155CC0] px-3 py-2 text-xs font-semibold text-white shrink-0 transition-colors"
            >
              {isRtl ? 'تطبيق فوري' : 'Apply'}
            </button>
          )}
        </div>
      )}

      {libraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLibraryOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[82vh] flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0E1523] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-white/[0.08] px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? `اختر صورة لـ: ${labelAr}` : `Choose Image: ${labelEn}`}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'اختر أي صورة من المكتبة لتطبيقها مباشرة في هذا الموضع'
                    : 'Pick any image from the library to apply directly to this slot'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {media.map((asset) => {
                const selected = asset.url === value;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      setLibraryOpen(false);
                      if (multiple && onMultiUpload) {
                        void onMultiUpload([asset.url]);
                        notify(isRtl ? 'تمت إضافة الصورة للمعرض.' : 'Image added to gallery.');
                      } else {
                        void applySelectedUrl(
                          asset.url,
                          'تم اختيار الصورة من المكتبة',
                          'Media image selected'
                        );
                      }
                    }}
                    className={`group relative overflow-hidden rounded-xl border text-start transition-colors ${
                      selected
                        ? 'border-[#1D72E8] ring-2 ring-[#1D72E8]/30'
                        : 'border-[#E2E8F0] dark:border-white/[0.08] hover:border-[#1D72E8]'
                    }`}
                  >
                    <div className="aspect-[16/10] bg-[#040E1A]">
                      <SafeImage
                        src={asset.url}
                        alt={asset.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-2.5 bg-white dark:bg-[#0B1220]">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">{asset.name}</p>
                    </div>
                    {selected && (
                      <span className="absolute top-2 end-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#1D72E8] text-white shadow">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
