import type { IEncryptedFile } from "matrix-encrypt-attachment";

export type ChatKind = "direct" | "group" | "channel";
export type Membership = "join" | "invite" | "knock" | "leave" | "ban";

export interface Session {
  baseUrl: string;
  userId: string;
  deviceId: string;
  accessToken: string;
}

export interface ChatSummary {
  id: string;
  kind: ChatKind;
  name: string;
  topic?: string;
  membership: Membership;
  /** True only when the room really has an m.room.encryption state event. */
  encrypted: boolean;
  /** Anyone on the server can join (channels). Never encrypted. */
  isPublic: boolean;
  unread: number;
  lastMessage?: { senderName: string; text: string; ts: number };
  myPowerLevel: number;
  memberCount: number;
  /** For direct chats: the other side. */
  peerId?: string;
  archived: boolean;
  pinned: string[];
}

export interface ImageInfo {
  /** Plain mxc:// for public rooms. */
  url?: string;
  /** Encrypted file descriptor for E2EE rooms (the server only stores ciphertext). */
  file?: IEncryptedFile & { url: string };
  mimetype?: string;
  w?: number;
  h?: number;
  size?: number;
  name: string;
}

export interface ReactionSummary {
  key: string;
  count: number;
  mine: boolean;
  myEventId?: string;
}

export type MessageKind = "text" | "image" | "announcement" | "undecryptable" | "unsupported";

export interface Message {
  id: string;
  roomId: string;
  sender: string;
  senderName: string;
  ts: number;
  kind: MessageKind;
  body: string;
  image?: ImageInfo;
  replyTo?: { id: string; senderName: string; body: string };
  reactions: ReactionSummary[];
  edited: boolean;
  pending: boolean;
  failed: boolean;
  /** Event was E2EE on the wire. */
  encrypted: boolean;
  forwarded: boolean;
}

export interface SearchHit {
  roomId: string;
  roomName: string;
  message: Message;
}

export interface UserHit {
  userId: string;
  displayName: string;
}

export interface PublicRoomHit {
  roomId: string;
  name: string;
  topic?: string;
  members: number;
  alias?: string;
}

export interface JoinRequest {
  userId: string;
  displayName: string;
  reason?: string;
}

export interface DeviceInfo {
  deviceId: string;
  displayName?: string;
  lastSeenTs?: number;
  current: boolean;
}

export const ANNOUNCEMENT_EVENT = "ua.povistka.announcement";
export const CHAT_KIND_EVENT = "ua.povistka.kind";
export const ARCHIVE_TAG = "ua.povistka.archive";
export const FORWARDED_KEY = "ua.povistka.forwarded";
export const ADMIN_LEVEL = 50;
export const MODERATOR_LEVEL = 25;
/** Room creator in room v12+ (cannot be demoted). */
export const OWNER_LEVEL = 100;
