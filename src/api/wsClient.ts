import { ENV } from '../config/env';
import { secureStorage } from '../services/secureStorage';

export type WsConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export interface WsEventMessage {
  type: 'connected' | 'pong' | 'alarm_created' | 'alarm_updated' | 'alarm_deleted' | 'approval_updated';
  data?: Record<string, unknown>;
  timestamp?: string;
}

type EventListener = (msg: WsEventMessage) => void;
type StateListener = (state: WsConnectionState) => void;

/**
 * Singleton authenticated WebSocket manager with exponential backoff reconnect
 * and duplicate-listener protection.
 */
class RealtimeWsClient {
  private socket: WebSocket | null = null;
  private eventListeners = new Set<EventListener>();
  private stateListeners = new Set<StateListener>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private shouldReconnect = false;
  private retryCount = 0;
  private state: WsConnectionState = 'disconnected';

  private setState(next: WsConnectionState) {
    this.state = next;
    this.stateListeners.forEach((cb) => cb(next));
  }

  getState(): WsConnectionState {
    return this.state;
  }

  subscribeEvents(cb: EventListener): () => void {
    this.eventListeners.add(cb);
    return () => {
      this.eventListeners.delete(cb);
    };
  }

  subscribeState(cb: StateListener): () => void {
    this.stateListeners.add(cb);
    cb(this.state);
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  async connect(): Promise<void> {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const token = await secureStorage.getAccessToken();
    if (!token) {
      this.setState('disconnected');
      return;
    }

    this.shouldReconnect = true;
    this.setState(this.retryCount > 0 ? 'reconnecting' : 'connecting');

    const baseWs = ENV.WS_URL.replace(/\/+$/, '');
    const url = `${baseWs}/ws/alerts?token=${encodeURIComponent(token)}`;

    try {
      const ws = new WebSocket(url);
      this.socket = ws;

      ws.onopen = () => {
        this.retryCount = 0;
        this.setState('connected');
        this.startPing();
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as WsEventMessage;
          if (parsed && typeof parsed.type === 'string') {
            this.eventListeners.forEach((cb) => cb(parsed));
          }
        } catch {
          // Ignore non-JSON frames
        }
      };

      ws.onerror = () => {
        // Error handled by onclose reconnect flow
      };

      ws.onclose = () => {
        this.stopPing();
        this.socket = null;
        if (this.shouldReconnect) {
          this.scheduleReconnect();
        } else {
          this.setState('disconnected');
        }
      };
    } catch {
      if (this.shouldReconnect) {
        this.scheduleReconnect();
      }
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.retryCount = 0;
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      try {
        this.socket.close();
      } catch {}
      this.socket = null;
    }
    this.setState('disconnected');
  }

  private startPing() {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        try {
          this.socket.send('ping');
        } catch {}
      }
    }, 25_000);
  }

  private stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.setState('reconnecting');
    const delayMs = Math.min(20_000, 2_000 * Math.pow(2, this.retryCount));
    this.retryCount += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delayMs);
  }
}

export const wsClient = new RealtimeWsClient();
