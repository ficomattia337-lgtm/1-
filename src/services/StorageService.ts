import { AppState } from '../types/os';
import { createBlankAppState, createInitialAppState } from '../data/mockData';

const LOCAL_STATE_KEY = 'unopercento_os_state_v1';
const SYNC_ROOM_KEY = 'unopercento_sync_room_v1';
const BROADCAST_CHANNEL_NAME = 'unopercento_os_channel';

export type SyncStatus = 'local_only' | 'syncing' | 'synced' | 'offline';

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
    },
    finance: {
      ...defaults.finance,
      ...(raw.finance || {}),
    },
    cycle: {
      ...defaults.cycle,
      ...(raw.cycle || {}),
    },
  };
}

/**
 * StorageService
 * --------------
 * Layer di persistenza Local-First + Sincronizzazione PC <-> Telefono senza API key:
 * 1. Salva sempre in modo immediato su localStorage (nessuna chiave richiesta).
 * 2. Quando l'utente attiva un Codice di Collegamento (es. 1P-4829-KM),
 *    sincronizza automaticamente lo stato con /api/sync/:roomId e tra schede via BroadcastChannel.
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

  /** Legge eventuale codice stanza passato nell'URL (?syncRoom=...) */
  public consumeRoomFromUrl(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      const url = new URL(window.location.href);
      const room = url.searchParams.get('syncRoom');
      if (room && /^[A-Z0-9-]{4,28}$/i.test(room.trim())) {
        const normalized = room.trim().toUpperCase();
        this.setSyncRoomCode(normalized);
        url.searchParams.delete('syncRoom');
        window.history.replaceState({}, '', url.toString());
        return normalized;
      }
    } catch {
      // ignore URL parsing issues
    }
    return null;
  }

  public getSyncRoomCode(): string | null {
    try {
      const code = localStorage.getItem(SYNC_ROOM_KEY);
      return code && code.trim() ? code.trim().toUpperCase() : null;
    } catch {
      return null;
    }
  }

  public setSyncRoomCode(code: string | null): void {
    try {
      if (!code || !code.trim()) {
        localStorage.removeItem(SYNC_ROOM_KEY);
      } else {
        localStorage.setItem(SYNC_ROOM_KEY, code.trim().toUpperCase());
      }
    } catch {
      // ignore
    }
  }

  public generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const part = (len: number) =>
      Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const code = `1P-${part(4)}-${part(3)}`;
    this.setSyncRoomCode(code);
    return code;
  }

  public getPairingLink(code: string): string {
    if (typeof window === 'undefined') return '';
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('syncRoom', code);
    return url.toString();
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

  /** Salva immediatamente lo stato su localStorage e notifica altre schede */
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

  /** Esporta backup JSON */
  public exportAsJson(state: AppState): string {
    return JSON.stringify(state, null, 2);
  }

  /** Importa backup JSON validato */
  public importFromJson(raw: string): AppState | null {
    try {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && parsed.profile && Array.isArray(parsed.habits) && parsed.wellness) {
        const merged = mergeWithDefaults(parsed);
        return this.saveLocalState(merged);
      }
      return null;
    } catch {
      return null;
    }
  }

  /** Invia lo stato alla stanza di collegamento PC <-> Telefono */
  public async pushToSyncRoom(
    roomId: string,
    state: AppState
  ): Promise<{ state: AppState; pulledRemote: boolean }> {
    const response = await fetch(`/api/sync/${encodeURIComponent(roomId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, updatedAt: state.lastUpdated }),
    });
    if (!response.ok) {
      throw new Error('SYNC_PUSH_FAILED');
    }
    const data = (await response.json()) as {
      status: string;
      state?: Partial<AppState>;
    };
    if (data.status === 'remote_newer' && data.state) {
      const merged = mergeWithDefaults(data.state);
      this.saveLocalState(merged, false);
      return { state: merged, pulledRemote: true };
    }
    return { state, pulledRemote: false };
  }

  /** Recupera lo stato dalla stanza di collegamento PC <-> Telefono */
  public async pullFromSyncRoom(
    roomId: string,
    localState: AppState
  ): Promise<{ state: AppState; direction: 'pulled' | 'pushed' | 'unchanged' }> {
    const response = await fetch(`/api/sync/${encodeURIComponent(roomId)}`);
    if (response.status === 404) {
      // Prima connessione di questa stanza: carica i dati locali come base condivisa
      await this.pushToSyncRoom(roomId, localState);
      return { state: localState, direction: 'pushed' };
    }
    if (!response.ok) {
      throw new Error('SYNC_PULL_FAILED');
    }
    const data = (await response.json()) as {
      exists: boolean;
      state?: Partial<AppState>;
      updatedAt?: string;
    };
    if (data.exists && data.state) {
      const remoteTs = new Date(data.updatedAt || data.state.lastUpdated || 0).getTime();
      const localTs = new Date(localState.lastUpdated || 0).getTime();
      if (remoteTs > localTs + 250) {
        const merged = mergeWithDefaults(data.state);
        this.saveLocalState(merged, false);
        return { state: merged, direction: 'pulled' };
      }
      if (localTs > remoteTs + 250) {
        await this.pushToSyncRoom(roomId, localState);
        return { state: localState, direction: 'pushed' };
      }
    }
    return { state: localState, direction: 'unchanged' };
  }
}

export const StorageService = new StorageServiceImpl();
