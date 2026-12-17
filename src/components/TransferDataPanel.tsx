import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Copy,
  Check,
  Download,
  Upload,
  ArrowLeftRight,
  Info,
  ClipboardPaste,
  QrCode,
  Camera,
  AlertTriangle,
} from 'lucide-react';
import { AppState } from '../types/os';
import { MAX_QR_PAYLOAD_CHARS, StorageService } from '../services/StorageService';
import { QrCameraScanner } from './QrCameraScanner';

interface TransferDataPanelProps {
  state: AppState;
  onReplaceState: (next: AppState) => void;
  onCloseModal?: () => void;
}

export const TransferDataPanel: React.FC<TransferDataPanelProps> = ({
  state,
  onReplaceState,
  onCloseModal,
}) => {
  const [importText, setImportText] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [showRawCode, setShowRawCode] = useState(false);
  const [showQrPanel, setShowQrPanel] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const dataCode = useMemo(() => StorageService.exportAsDataCode(state), [state]);
  const qrResult = useMemo(() => StorageService.buildQrTransferPayload(state), [state]);

  useEffect(() => {
    let active = true;
    if (qrResult.tooLarge || !qrResult.payload) {
      setQrDataUrl(null);
      return;
    }

    QRCode.toDataURL(qrResult.payload, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: 'L',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [qrResult]);

  const handleCopyDataCode = async () => {
    try {
      await navigator.clipboard.writeText(dataCode);
      setCopiedCode(true);
      setStatusMessage({
        kind: 'success',
        text: 'Codice dati copiato negli appunti! Incollalo sull’altro dispositivo in "Importa codice dati".',
      });
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setShowRawCode(true);
      setStatusMessage({
        kind: 'error',
        text: 'Copia automatica non disponibile: seleziona e copia il codice mostrato qui sotto.',
      });
    }
  };

  const handleDownloadJson = () => {
    const json = StorageService.exportAsJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unopercento-dati-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({
      kind: 'success',
      text: 'File JSON scaricato. Puoi caricarlo sull’altro dispositivo tramite "Carica JSON".',
    });
  };

  const importRawPayload = (raw: string, sourceLabel: string) => {
    const imported = StorageService.importFromCodeOrJson(raw);
    if (imported) {
      onReplaceState(imported);
      setImportText('');
      setScannerOpen(false);
      setStatusMessage({
        kind: 'success',
        text: `Dati importati con successo ${sourceLabel} e salvati su questo dispositivo!`,
      });
    } else {
      setStatusMessage({
        kind: 'error',
        text: 'Codice dati, link QR o JSON non valido. Assicurati che sia completo.',
      });
    }
  };

  const handleImportText = (e: React.FormEvent) => {
    e.preventDefault();
    importRawPayload(importText, 'dal testo incollato');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importRawPayload(String(reader.result || ''), 'dal file JSON');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <ArrowLeftRight className="w-5 h-5 text-violet-500 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg font-semibold">
              Trasferisci & Condividi con QR (PC ↔ Telefono)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Inquadra il QR code dal telefono oppure copia/scarica il codice dati senza chiavi API.
            </p>
          </div>
        </div>
        {onCloseModal && (
          <button
            onClick={onCloseModal}
            className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Chiudi
          </button>
        )}
      </div>

      {/* Explicit Local-Only Notice */}
      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Salvataggio locale automatico attivo:</strong> i dati restano su questo dispositivo finché non li esporti o condividi via QR sull&apos;altro dispositivo.
        </span>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            statusMessage.kind === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* QR Code Share & Scan Section */}
      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/80 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-violet-500" />
            <span className="text-sm font-semibold">Condividi / Importa con QR</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScannerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{scannerOpen ? 'Chiudi fotocamera' : 'Scansiona QR da Telefono'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQrPanel((v) => !v)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              {showQrPanel ? 'Nascondi QR' : 'Mostra QR'}
            </button>
          </div>
        </div>

        {scannerOpen && (
          <QrCameraScanner
            onDetected={(raw) => importRawPayload(raw, 'dal QR code')}
            onClose={() => setScannerOpen(false)}
          />
        )}

        {showQrPanel && (
          <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
            {qrResult.tooLarge ? (
              <div className="w-full p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    Dati troppo grandi per un singolo QR code ({qrResult.length} / {MAX_QR_PAYLOAD_CHARS} caratteri)
                  </div>
                  <p>
                    Hai accumulato molti appunti o storico: per evitare errori di lettura, usa <strong>Copia codice dati</strong> oppure <strong>Scarica JSON</strong> qui sotto.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="p-3 rounded-2xl bg-white border border-zinc-200 shadow-sm shrink-0">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Code trasferimento dati UnoPercento"
                      className="w-44 h-44 block"
                    />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center text-xs text-zinc-500">
                      Generazione QR...
                    </div>
                  )}
                </div>
                <div className="space-y-2 text-xs text-zinc-600 dark:text-slate-300">
                  <div className="font-semibold text-zinc-900 dark:text-slate-100">
                    {qrResult.mode === 'link'
                      ? 'QR con link diretto pronto'
                      : 'QR con codice compatto pronto'}
                  </div>
                  <p className="leading-relaxed">
                    {qrResult.mode === 'link'
                      ? 'Inquadra questo QR con la fotocamera del telefono (o con "Scansiona QR da Telefono"): i dati verranno riconosciuti automaticamente.'
                      : 'I dati sono compatti per entrare in un QR: inquadralo direttamente usando "Scansiona QR da Telefono" qui dentro.'}
                  </p>
                  <div className="font-mono text-[11px] text-zinc-500 dark:text-slate-400 tabular-nums">
                    Dimensione compressa: {qrResult.length} / {MAX_QR_PAYLOAD_CHARS} caratteri
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Fallback Always Available: Copy Data Code & JSON */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 space-y-3">
          <div className="text-sm font-semibold">Esporta codice dati / JSON</div>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Alternativa sicura per qualsiasi dimensione di dati: copia il codice negli appunti o scarica il file JSON.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyDataCode}
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Codice copiato!' : 'Copia codice dati'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-[#121622] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Scarica JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowRawCode((v) => !v)}
            className="text-[11px] font-medium text-violet-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            {showRawCode ? 'Nascondi codice testuale' : 'Mostra codice testuale per copia manuale'}
          </button>

          {showRawCode && (
            <textarea
              readOnly
              rows={3}
              value={dataCode}
              onFocus={(e) => e.target.select()}
              className="w-full p-2.5 text-[11px] font-mono rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none select-all"
            />
          )}
        </div>

        <form
          onSubmit={handleImportText}
          className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 space-y-3"
        >
          <div className="text-sm font-semibold">Importa codice / link QR / JSON</div>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Se la fotocamera è bloccata o non disponibile, incolla qui il codice dati (o il link del QR) oppure carica un file JSON.
          </p>
          <textarea
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Incolla codice (1P2:...), link QR (?d=...) o JSON..."
            className="w-full p-2.5 text-xs font-mono rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none focus:border-violet-400 resize-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!importText.trim()}
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Importa codice</span>
            </button>

            <label className="min-h-[42px] px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-[#121622] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Carica JSON</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>
        </form>
      </div>
    </div>
  );
};
