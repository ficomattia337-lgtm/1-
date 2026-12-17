import LZString from 'lz-string';
import { AppState } from '../types/os';
import { createBlankAppState, createInitialAppState } from '../data/mockData';

const LOCAL_STATE_KEY = 'unopercento_os_state_v1';
const BROADCAST_CHANNEL_NAME = 'unopercento_os_channel';
const DATA_CODE_PREFIX_V1 = '1P1:';
const DATA_CODE_PREFIX_V2 = '1P2:';
export const MAX_QR_PAYLOAD_CHARS = 2200;

export interface QrPayloadResult {
  payload: string;
  mode: 'link' | 'code' | 'too_large';
  length: number;
  tooLarge: boolean;
}

function mergeWithDefaults(raw: Partial<AppState>): AppState {
  const defaults = createInitialAppState();
  return {
    ...defaults,
    ...raw,
    version: 2,
    profile: {
      ...defaults.profile,
      ...(raw.profile || {}),
      optionalModules: {
        ...defaults.profile.optionalModules,
        ...(raw.profile?.optionalModules || {}),
      },
    },
    checkIn: {
      ...defaults.checkIn,
      ...(raw.checkIn || {}),
      gratitudeLines:
        raw.checkIn?.gratitudeLines && raw.checkIn.gratitudeLines.length === 3
          ? raw.checkIn.gratitudeLines
          : defaults.checkIn.gratitudeLines,
    },
    wellness: {
      ...defaults.wellness,
      ...(raw.wellness || {}),
      sleepChecklist: {
        ...defaults.wellness.sleepChecklist,
        ...(raw.wellness?.sleepChecklist || {}),
      },
    },
    study: {
      ...defaults.study,
      ...(raw.study || {}),
    },
    sport: {
      ...defaults.sport,
      ...(raw.sport || {}),
      weeklyPlan: Array.isArray(raw.sport?.weeklyPlan)
        ? raw.sport.weeklyPlan.map((item) => ({
            ...item,
            durationMin: Number(item.durationMin) > 0 ? Number(item.durationMin) : 30,
            timeSlot: item.timeSlot || 'Orario libero',
          }))
        : defaults.sport.weeklyPlan,
    },
    finance: {
      ...defaults.finance,
      ...(raw.finance || {}),
      initialBalance:
        typeof raw.finance?.initialBalance === 'number'
          ? raw.finance.initialBalance
          : defaults.finance.initialBalance,
    },
    cycle: {
      ...defaults.cycle,
      ...(raw.cycle || {}),
    },
  };
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * StorageService
 * --------------
 * Salvataggio automatico istantaneo su localStorage + trasferimento portatile
 * tra PC e smartphone tramite QR code compatto, Codice Dati testuale o file JSON.
 * Zero chiavi API e zero blocchi di rete.
 */
class StorageServiceImpl {
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      } catch {
        this.channel = null;
      }
    }
  }

  /** Carica lo stato iniziale dal localStorage (applicando eventuale auto-reset all'apertura) */
  public loadLocalState(): AppState {
    try {
      const raw = localStorage.getItem(LOCAL_STATE_KEY);
      if (!raw) {
        const initial = createInitialAppState();
        this.saveLocalState(initial, false);
        return initial;
      }
      const parsed = mergeWithDefaults(JSON.parse(raw) as Partial<AppState>);
      if (parsed.profile.autoResetOnOpen) {
        const cleared = createBlankAppState(parsed);
        this.saveLocalState(cleared, false);
        return cleared;
      }
      return parsed;
    } catch {
      return createInitialAppState();
    }
  }

  /** Salva immediatamente lo stato su localStorage e aggiorna eventuali altre schede aperte */
  public saveLocalState(state: AppState, broadcast = true): AppState {
    const toSave: AppState = {
      ...state,
      lastUpdated: new Date().toISOString(),
    };
    try {
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(toSave));
      if (broadcast && this.channel) {
        this.channel.postMessage({ type: 'state_update', state: toSave });
      }
    } catch (err) {
      console.error('Errore salvataggio locale:', err);
    }
    return toSave;
  }

  public subscribeBroadcast(onUpdate: (state: AppState) => void): () => void {
    if (!this.channel) return () => {};
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type === 'state_update' && ev.data.state) {
        onUpdate(mergeWithDefaults(ev.data.state as Partial<AppState>));
      }
    };
    this.channel.addEventListener('message', handler);
    return () => this.channel?.removeEventListener('message', handler);
  }

  /** Azzera tutti i dati per ripartire da zero */
  public resetAllToBlank(current?: AppState): AppState {
    const blank = createBlankAppState(current);
    return this.saveLocalState(blank);
  }

  /** Ripristina i dati dimostrativi in italiano */
  public resetDemoData(): AppState {
    const fresh = createInitialAppState();
    return this.saveLocalState(fresh);
  }

  /** Esporta backup JSON formattato */
  public exportAsJson(state: AppState): string {
    return JSON.stringify(state, null, 2);
  }

  /** Genera un Codice Dati compatto (compresso) copiabile negli appunti */
  public exportAsDataCode(state: AppState): string {
    const compactJson = JSON.stringify(state);
    const compressed = LZString.compressToEncodedURIComponent(compactJson);
    return `${DATA_CODE_PREFIX_V2}${compressed}`;
  }

  /** Prepara il payload per il QR code con controllo automatico della capienza */
  public buildQrTransferPayload(state: AppState): QrPayloadResult {
    const compactJson = JSON.stringify(state);
    const compressed = LZString.compressToEncodedURIComponent(compactJson);
    const codePayload = `${DATA_CODE_PREFIX_V2}${compressed}`;

    let linkPayload = codePayload;
    if (typeof window !== 'undefined') {
      const base = `${window.location.origin}${window.location.pathname}`;
      linkPayload = `${base}?d=${compressed}`;
    }

    if (linkPayload.length <= MAX_QR_PAYLOAD_CHARS) {
      return {
        payload: linkPayload,
        mode: 'link',
        length: linkPayload.length,
        tooLarge: false,
      };
    }

    if (codePayload.length <= MAX_QR_PAYLOAD_CHARS) {
      return {
        payload: codePayload,
        mode: 'code',
        length: codePayload.length,
        tooLarge: false,
      };
    }

    return {
      payload: '',
      mode: 'too_large',
      length: codePayload.length,
      tooLarge: true,
    };
  }

  /** Decodifica senza salvare subito (utile per conferma importazione da URL QR) */
  public parseCodeOrJson(raw: string): AppState | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    try {
      let jsonText = trimmed;

      // Supporta link completo con ?d=...
      if (/^https?:\/\//i.test(trimmed) || trimmed.includes('?d=')) {
        const parsedUrl = new URL(
          trimmed.startsWith('http') ? trimmed : `https://example.com/${trimmed.replace(/^\/+/, '')}`
        );
        const param = parsedUrl.searchParams.get('d');
        if (!param) return null;
        const decompressed = LZString.decompressFromEncodedURIComponent(param);
        if (!decompressed) return null;
        jsonText = decompressed;
      } else if (trimmed.startsWith(DATA_CODE_PREFIX_V2)) {
        const decompressed = LZString.decompressFromEncodedURIComponent(
          trimmed.slice(DATA_CODE_PREFIX_V2.length).trim()
        );
        if (!decompressed) return null;
        jsonText = decompressed;
      } else if (trimmed.startsWith(DATA_CODE_PREFIX_V1)) {
        jsonText = base64ToUtf8(trimmed.slice(DATA_CODE_PREFIX_V1.length).trim());
      }

      const parsed = JSON.parse(jsonText) as Partial<AppState>;
      if (parsed && parsed.profile && Array.isArray(parsed.habits) && parsed.wellness) {
        return mergeWithDefaults(parsed);
      }
      return null;
    } catch {
      return null;
    }
  }

  /** Importa e salva un Codice Dati (1P2:.../1P1:...), un link QR (?d=...) oppure JSON */
  public importFromCodeOrJson(raw: string): AppState | null {
    const parsed = this.parseCodeOrJson(raw);
    if (!parsed) return null;
    return this.saveLocalState(parsed);
  }

  /** Verifica all'apertura se l'URL contiene dati compressi da un QR (?d=...) e ripulisce l'URL */
  public consumeQrDataFromUrl(): AppState | null {
    if (typeof window === 'undefined') return null;
    try {
      const url = new URL(window.location.href);
      const d = url.searchParams.get('d');
      if (!d) return null;
      const decompressed = LZString.decompressFromEncodedURIComponent(d);
      url.searchParams.delete('d');
      window.history.replaceState({}, '', url.toString());
      if (!decompressed) return null;
      return this.parseCodeOrJson(decompressed);
    } catch {
      return null;
    }
  }

  /** Fallback helper per legacy base64 */
  public exportLegacyBase64(state: AppState): string {
    return `${DATA_CODE_PREFIX_V1}${utf8ToBase64(JSON.stringify(state))}`;
  }
}

export const StorageService = new StorageServiceImpl();
