import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`flex items-center justify-center gap-2 rounded-lg font-bold whitespace-nowrap transition active:scale-95 ${
          compact
            ? 'leaf-button w-full py-2 text-xs'
            : 'leaf-button px-4 py-2 text-xs shadow-md'
        }`}
      >
        <Download className="h-3.5 w-3.5" />
        Instal Aplikasi
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition ${
            compact
              ? 'wood-button w-full py-2 text-xs'
              : 'wood-button px-4 py-2 text-xs'
          }`}
        >
          <Share className="h-3.5 w-3.5" />
          Instal di iPhone / iPad
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="parchment-panel w-full max-w-sm rounded-xl p-5 text-left text-[#3a2415] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-pixel text-sm text-[#3a2415]">Instal Elaria</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded p-1 hover:bg-[#4a311f]/15"
                  aria-label="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs leading-relaxed text-[#4f331f]">
                <li>
                  1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                </li>
                <li>
                  2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                </li>
                <li>
                  3. Ketuk <strong>Tambah</strong> untuk memainkan Elaria layar penuh seperti aplikasi.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="leaf-button mt-4 w-full rounded-lg py-2 text-xs font-bold"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
