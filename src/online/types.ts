// Datové typy pro budoucí online režim (zatím bez serveru).
// Plán: účet + přátelé + realtime kanál na partii (např. Supabase Realtime nebo vlastní WebSocket server).

export type PresenceStatus = 'online' | 'ingame' | 'offline';

export interface Friend {
  id: string;
  name: string;
  rating: number;
  status: PresenceStatus;
}

/** Zprávy posílané mezi hráči během online partie. */
export type OnlineMessage =
  | { type: 'move'; uci: string; clock: { w: number; b: number } }
  | { type: 'chat'; text: string }
  | { type: 'quick'; text: string }
  | { type: 'draw_offer' }
  | { type: 'draw_answer'; accept: boolean }
  | { type: 'resign' }
  | { type: 'rematch_offer' }
  | { type: 'rematch_answer'; accept: boolean };

export const QUICK_CHAT = ['GG', 'LOL', 'Bruh', 'Hezký tah!', 'To byl plán', 'Ups', 'Ještě jednu?', 'Díky za hru'];
