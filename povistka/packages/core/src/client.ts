import {
  ClientEvent,
  createClient,
  EventStatus,
  EventType,
  JoinRule,
  MatrixEventEvent,
  MsgType,
  PendingEventOrdering,
  Preset,
  RelationType,
  RoomEvent,
  RoomMemberEvent,
  RoomStateEvent,
  SyncState,
  Visibility,
  type MatrixClient,
  type MatrixEvent,
  type Room,
} from "matrix-js-sdk";
import { decodeRecoveryKey } from "matrix-js-sdk/lib/crypto-api";
import { decryptAttachment, encryptAttachment, type IEncryptedFile } from "matrix-encrypt-attachment";
import {
  ARCHIVE_TAG,
  FORWARDED_KEY,
  type SearchHit,
  ADMIN_LEVEL,
  OWNER_LEVEL,
  ANNOUNCEMENT_EVENT,
  CHAT_KIND_EVENT,
  type ChatKind,
  type ChatSummary,
  type DeviceInfo,
  type ImageInfo,
  type JoinRequest,
  type Message,
  type PublicRoomHit,
  type ReactionSummary,
  type Session,
  type UserHit,
} from "./model";

type Listener = () => void;

export interface IncomingNotice {
  roomId: string;
  senderName: string;
  roomName: string;
  kind: ChatKind;
}

export interface StartOptions {
  /**
   * Prefix for the IndexedDB crypto store. Keys survive restarts only if the
   * platform has persistent IndexedDB (browser). Default: "povistka".
   */
  cryptoDbPrefix?: string;
  /** Events per room fetched by the first sync. */
  initialSyncLimit?: number;
}

/** True when this JS runtime can run the Rust crypto (WASM). Hermes cannot. */
export function e2eeSupported(): boolean {
  return typeof (globalThis as { WebAssembly?: unknown }).WebAssembly === "object" &&
    typeof (globalThis as { indexedDB?: unknown }).indexedDB !== "undefined";
}

export const INVITE_LINK_PREFIX = "povistka:join/";

export function makeInviteLink(roomId: string): string {
  return INVITE_LINK_PREFIX + encodeURIComponent(roomId);
}

export function parseInviteLink(text: string): string | null {
  const t = text.trim();
  const i = t.indexOf(INVITE_LINK_PREFIX);
  if (i === -1) return null;
  const id = decodeURIComponent(t.slice(i + INVITE_LINK_PREFIX.length).split(/[\s?#]/)[0] ?? "");
  // Room v12 IDs have no ":server" part; aliases always do.
  return /^(![^\s:/]+(:\S+)?|#[^\s:]+:\S+)$/.test(id) ? id : null;
}

/** Normalises "@nick", "nick" or a full MXID to a full MXID on this server. */
export function toUserId(input: string, serverName: string): string {
  const t = input.trim().replace(/^@/, "");
  return t.includes(":") ? `@${t}` : `@${t.toLowerCase()}:${serverName}`;
}

export async function login(baseUrl: string, username: string, password: string, deviceName = "Повістка"): Promise<Session> {
  const tmp = createClient({ baseUrl });
  const res = await tmp.loginRequest({
    type: "m.login.password",
    identifier: { type: "m.id.user", user: username.trim().replace(/^@/, "") },
    password,
    initial_device_display_name: deviceName,
  });
  return { baseUrl, userId: res.user_id, deviceId: res.device_id, accessToken: res.access_token };
}

export class PovistkaClient {
  readonly mx: MatrixClient;
  readonly session: Session;
  private listeners = new Set<Listener>();
  private notifyTimer: ReturnType<typeof setTimeout> | null = null;
  private _ready = false;
  private _e2ee = false;
  private knocked = new Set<string>();
  private recoveryKey: Uint8Array<ArrayBuffer> | null = null;
  private incoming = new Set<(n: IncomingNotice) => void>();
  private syncState: SyncState | null = null;
  private mediaCache = new Map<string, Promise<Uint8Array>>();

  constructor(session: Session) {
    this.session = session;
    this.mx = createClient({
      baseUrl: session.baseUrl,
      accessToken: session.accessToken,
      userId: session.userId,
      deviceId: session.deviceId,
      timelineSupport: true,
      cryptoCallbacks: {
        // Secret storage is unlocked only with the user's recovery key, held in memory.
        getSecretStorageKey: async ({ keys }) => {
          const id = Object.keys(keys)[0];
          return this.recoveryKey && id ? [id, this.recoveryKey] : null;
        },
      },
    });
  }

  get userId(): string {
    return this.session.userId;
  }
  get serverName(): string {
    return this.userId.slice(this.userId.indexOf(":") + 1);
  }
  get ready(): boolean {
    return this._ready;
  }
  /** E2EE really initialised on this device (not just "supported"). */
  get e2ee(): boolean {
    return this._e2ee;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify = (): void => {
    if (this.notifyTimer) return;
    this.notifyTimer = setTimeout(() => {
      this.notifyTimer = null;
      for (const l of this.listeners) l();
    }, 30);
  };

  async start(opts: StartOptions = {}): Promise<void> {
    if (e2eeSupported()) {
      await this.mx.initRustCrypto({ cryptoDatabasePrefix: opts.cryptoDbPrefix ?? "povistka" });
      this._e2ee = true;
    }
    const mx = this.mx;
    mx.on(RoomEvent.Timeline, this.notify);
    mx.on(RoomEvent.LocalEchoUpdated, this.notify);
    mx.on(RoomEvent.Redaction, this.notify);
    mx.on(RoomEvent.Name, this.notify);
    mx.on(RoomEvent.Receipt, this.notify);
    mx.on(RoomEvent.MyMembership, this.onMyMembership);
    mx.on(RoomStateEvent.Events, this.notify);
    mx.on(RoomMemberEvent.Membership, this.notify);
    mx.on(MatrixEventEvent.Decrypted, this.notify);
    mx.on(ClientEvent.Room, this.notify);
    mx.on(ClientEvent.AccountData, this.notify);
    mx.on(RoomEvent.Timeline, this.onLiveEvent);
    mx.on(ClientEvent.Sync, this.onSyncState);

    const firstSync = new Promise<void>((resolve, reject) => {
      const onSync = (state: SyncState): void => {
        if (state === SyncState.Prepared || state === SyncState.Syncing) {
          mx.off(ClientEvent.Sync, onSync);
          resolve();
        } else if (state === SyncState.Error) {
          // keep waiting; the SDK retries. Surface auth errors though.
        }
      };
      mx.on(ClientEvent.Sync, onSync);
      setTimeout(() => reject(new Error("sync timeout")), 60_000);
    });
    await mx.startClient({ pendingEventOrdering: PendingEventOrdering.Detached, initialSyncLimit: opts.initialSyncLimit ?? 40, lazyLoadMembers: true });
    await firstSync;
    this._ready = true;
    this.notify();
  }

  /** "online" while sync works; "offline" when the server is unreachable. */
  get connection(): "online" | "offline" {
    return this.syncState === SyncState.Error || this.syncState === SyncState.Reconnecting ? "offline" : "online";
  }

  private onSyncState = (state: SyncState, prev: SyncState | null): void => {
    this.syncState = state;
    // Offline send queue: when the connection comes back, resend what failed.
    if (state === SyncState.Syncing && (prev === SyncState.Error || prev === SyncState.Reconnecting)) {
      for (const room of this.mx.getRooms()) void this.retryFailed(room.roomId).catch(() => undefined);
    }
    this.notify();
  };

  /**
   * Notifications carry only "<name> · new message" — never the text, so
   * nothing private ends up on the lock screen or in a push payload.
   */
  onIncoming(fn: (n: IncomingNotice) => void): () => void {
    this.incoming.add(fn);
    return () => this.incoming.delete(fn);
  }

  private onLiveEvent = (ev: MatrixEvent, room: Room | undefined, toStart: boolean | undefined, removed: boolean, data: { liveEvent?: boolean }): void => {
    if (!this._ready || toStart || removed || !data?.liveEvent || !room) return;
    if (ev.getSender() === this.userId) return;
    const t = ev.getType();
    if (t !== EventType.RoomMessage && t !== EventType.RoomMessageEncrypted && t !== ANNOUNCEMENT_EVENT) return;
    if (ev.getRelation()?.rel_type === RelationType.Replace) return;
    const notice: IncomingNotice = {
      roomId: room.roomId,
      senderName: ev.sender?.name ?? ev.getSender() ?? "",
      roomName: this.summarise(room).name,
      kind: this.roomKind(room),
    };
    for (const fn of this.incoming) fn(notice);
  };

  stop(): void {
    this.mx.stopClient();
    this.listeners.clear();
  }

  /** Invalidates the access token on the server and wipes this device. */
  async logout(): Promise<void> {
    await this.mx.logout(true);
    await this.mx.clearStores?.();
  }

  // ---------------------------------------------------------------- accounts

  async displayName(userId = this.userId): Promise<string> {
    try {
      const p = await this.mx.getProfileInfo(userId, "displayname");
      return p.displayname ?? userId;
    } catch {
      return userId;
    }
  }

  async setDisplayName(name: string): Promise<void> {
    await this.mx.setDisplayName(name);
  }

  async searchUsers(term: string): Promise<UserHit[]> {
    const q = term.trim().replace(/^@/, "");
    if (!q) return [];
    const res = await this.mx.searchUserDirectory({ term: q, limit: 20 });
    return res.results
      .filter((u) => u.user_id !== this.userId)
      .map((u) => ({ userId: u.user_id, displayName: u.display_name ?? u.user_id }));
  }

  async devices(): Promise<DeviceInfo[]> {
    const { devices } = await this.mx.getDevices();
    return devices
      .map((d) => ({
        deviceId: d.device_id,
        displayName: d.display_name ?? undefined,
        lastSeenTs: d.last_seen_ts ?? undefined,
        current: d.device_id === this.session.deviceId,
      }))
      .sort((a, b) => Number(b.current) - Number(a.current) || (b.lastSeenTs ?? 0) - (a.lastSeenTs ?? 0));
  }

  /** Revokes another session on the server (requires the account password). */
  async revokeDevice(deviceId: string, password: string): Promise<void> {
    try {
      await this.mx.deleteDevice(deviceId);
    } catch (e) {
      const session = (e as { data?: { session?: string } }).data?.session;
      if (!session) throw e;
      await this.mx.deleteDevice(deviceId, {
        type: "m.login.password",
        identifier: { type: "m.id.user", user: this.userId },
        password,
        session,
      });
    }
  }

  // -------------------------------------------------------- access recovery

  /** True when this account has server-side encrypted key backup + secret storage. */
  async recoveryEnabled(): Promise<boolean> {
    const crypto = this.mx.getCrypto();
    if (!crypto) return false;
    // Account-level: a new device sees it too (before it has unlocked anything).
    const [keyId, backup] = await Promise.all([this.mx.secretStorage.getDefaultKeyId(), crypto.getKeyBackupInfo()]);
    return !!keyId && !!backup;
  }

  /**
   * Sets up cross-signing, secret storage and encrypted key backup. Returns the
   * recovery key: the ONLY way to read old E2EE history on a new device. The
   * server stores only ciphertext of the backup.
   */
  async setupRecovery(password: string): Promise<string> {
    const crypto = this.mx.getCrypto();
    if (!crypto) throw new Error("E2EE is not available on this device");
    const key = await crypto.createRecoveryKeyFromPassphrase();
    this.recoveryKey = key.privateKey;
    await crypto.bootstrapCrossSigning({
      setupNewCrossSigning: true,
      authUploadDeviceSigningKeys: async (makeRequest) => {
        await makeRequest({ type: "m.login.password", identifier: { type: "m.id.user", user: this.userId }, password });
      },
    });
    await crypto.bootstrapSecretStorage({
      createSecretStorageKey: async () => key,
      setupNewSecretStorage: true,
      setupNewKeyBackup: true,
    });
    if (!key.encodedPrivateKey) throw new Error("recovery key was not generated");
    return key.encodedPrivateKey;
  }

  /** On a new device: unlock the key backup with the recovery key and decrypt old history. */
  async restoreWithRecoveryKey(recoveryKey: string): Promise<number> {
    const crypto = this.mx.getCrypto();
    if (!crypto) throw new Error("E2EE is not available on this device");
    this.recoveryKey = decodeRecoveryKey(recoveryKey.trim());
    await crypto.loadSessionBackupPrivateKeyFromSecretStorage();
    // Also pull the cross-signing keys so this device becomes verified.
    await crypto.bootstrapCrossSigning({});
    await crypto.checkKeyBackupAndEnable();
    const res = await crypto.restoreKeyBackup();
    this.notify();
    return res.imported;
  }

  // ------------------------------------------------------------------ chats

  private roomKind(room: Room): ChatKind {
    const kind = room.currentState.getStateEvents(CHAT_KIND_EVENT, "")?.getContent()?.kind as ChatKind | undefined;
    if (kind === "direct" || kind === "group" || kind === "channel") return kind;
    if (this.directPeer(room)) return "direct";
    return room.getJoinRule() === JoinRule.Public ? "channel" : "group";
  }

  private directPeer(room: Room): string | undefined {
    const direct = (this.mx.getAccountData(EventType.Direct)?.getContent() ?? {}) as Record<string, string[]>;
    for (const [uid, rooms] of Object.entries(direct)) if (rooms.includes(room.roomId)) return uid;
    const kind = room.currentState.getStateEvents(CHAT_KIND_EVENT, "")?.getContent()?.kind;
    if (kind === "direct") {
      const other = room.getMembers().find((m) => m.userId !== this.userId);
      if (other) return other.userId;
      const inviter = room.getMember(this.userId)?.events.member?.getSender();
      if (inviter && inviter !== this.userId) return inviter;
    }
    return undefined;
  }

  powerLevel(roomId: string, userId = this.userId): number {
    const room = this.mx.getRoom(roomId);
    if (!room) return 0;
    // Room v12+ ("hydra"): creators are owners and are not listed in power_levels.
    const create = room.currentState.getStateEvents(EventType.RoomCreate, "");
    const version = String(create?.getContent()?.room_version ?? "1");
    if (create && (Number(version) >= 12 || version.includes("hydra"))) {
      const creators = [create.getSender(), ...((create.getContent().additional_creators as string[] | undefined) ?? [])];
      if (creators.includes(userId)) return OWNER_LEVEL;
    }
    const pl = room.currentState.getStateEvents(EventType.RoomPowerLevels, "")?.getContent() ?? {};
    return (pl.users?.[userId] as number | undefined) ?? (pl.users_default as number | undefined) ?? 0;
  }

  chat(roomId: string): ChatSummary | undefined {
    const room = this.mx.getRoom(roomId);
    return room ? this.summarise(room) : undefined;
  }

  private summarise(room: Room): ChatSummary {
    const kind = this.roomKind(room);
    const peerId = kind === "direct" ? this.directPeer(room) : undefined;
    let name = room.name;
    if (kind === "direct" && peerId) {
      name = room.getMember(peerId)?.name ?? this.mx.getUser(peerId)?.displayName ?? peerId;
    }
    const events = room.getLiveTimeline().getEvents();
    let last: ChatSummary["lastMessage"];
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i]!;
      const t = ev.getType();
      if (t === EventType.RoomMessage || t === ANNOUNCEMENT_EVENT || t === EventType.RoomMessageEncrypted) {
        if (ev.isRedacted() || ev.getRelation()?.rel_type === RelationType.Replace) continue;
        last = {
          senderName: ev.sender?.name ?? ev.getSender() ?? "",
          text: previewText(ev),
          ts: ev.getTs(),
        };
        break;
      }
    }
    const membership = (room.getMyMembership() ?? "leave") as ChatSummary["membership"];
    return {
      id: room.roomId,
      kind,
      name,
      topic: room.currentState.getStateEvents(EventType.RoomTopic, "")?.getContent()?.topic,
      membership,
      encrypted: room.hasEncryptionStateEvent(),
      isPublic: room.getJoinRule() === JoinRule.Public,
      unread: room.getUnreadNotificationCount() ?? 0,
      lastMessage: last,
      myPowerLevel: this.powerLevel(room.roomId),
      memberCount: room.getJoinedMemberCount(),
      peerId,
      archived: !!room.tags[ARCHIVE_TAG],
      pinned: (room.currentState.getStateEvents(EventType.RoomPinnedEvents, "")?.getContent()?.pinned as string[] | undefined) ?? [],
    };
  }

  /** Active chats, or only archived ones. Archive is a private room tag (synced across devices). */
  chats(opts: { archived?: boolean } = {}): ChatSummary[] {
    return this.mx
      .getRooms()
      .filter((r) => ["join", "invite"].includes(r.getMyMembership() ?? ""))
      .filter((r) => r.getType() !== "m.space")
      .map((r) => this.summarise(r))
      .filter((ch) => ch.archived === !!opts.archived)
      .sort((a, b) => {
        if (a.membership !== b.membership) return a.membership === "invite" ? -1 : 1;
        return (b.lastMessage?.ts ?? 0) - (a.lastMessage?.ts ?? 0);
      });
  }

  /** Finds the existing 1:1 chat with userId or creates an E2EE one. */
  async openDirect(userId: string): Promise<string> {
    const direct = (this.mx.getAccountData(EventType.Direct)?.getContent() ?? {}) as Record<string, string[]>;
    for (const rid of direct[userId] ?? []) {
      const room = this.mx.getRoom(rid);
      const m = room?.getMyMembership();
      if (room && (m === "join" || m === "invite")) return rid;
    }
    // Server-side existence check: fails with a clear error if the handle is unknown.
    await this.mx.getProfileInfo(userId);
    const { room_id } = await this.mx.createRoom({
      preset: Preset.TrustedPrivateChat,
      is_direct: true,
      invite: [userId],
      initial_state: [
        { type: CHAT_KIND_EVENT, state_key: "", content: { kind: "direct" } },
        ...(this._e2ee ? [encryptionState()] : []),
      ],
    });
    await this.mx.setAccountData(EventType.Direct, { ...direct, [userId]: [...(direct[userId] ?? []), room_id] });
    return room_id;
  }

  /** Private group: invite-only + knock (join requests), E2EE. */
  async createGroup(name: string, invite: string[] = []): Promise<string> {
    const { room_id } = await this.mx.createRoom({
      name,
      preset: Preset.PrivateChat,
      visibility: Visibility.Private,
      invite,
      initial_state: [
        { type: CHAT_KIND_EVENT, state_key: "", content: { kind: "group" } },
        { type: EventType.RoomJoinRules, state_key: "", content: { join_rule: JoinRule.Knock } },
        { type: EventType.RoomHistoryVisibility, state_key: "", content: { history_visibility: "invited" } },
        ...(this._e2ee ? [encryptionState()] : []),
      ],
      power_level_content_override: {
        events: { [ANNOUNCEMENT_EVENT]: ADMIN_LEVEL },
        invite: ADMIN_LEVEL,
        kick: ADMIN_LEVEL,
        ban: ADMIN_LEVEL,
        redact: ADMIN_LEVEL,
      },
    });
    return room_id;
  }

  /** Public broadcast channel: anyone can read, only admins (PL≥50) post. NOT encrypted. */
  async createChannel(name: string, topic?: string): Promise<string> {
    const { room_id } = await this.mx.createRoom({
      name,
      topic,
      preset: Preset.PublicChat,
      visibility: Visibility.Public,
      initial_state: [
        { type: CHAT_KIND_EVENT, state_key: "", content: { kind: "channel" } },
        { type: EventType.RoomHistoryVisibility, state_key: "", content: { history_visibility: "world_readable" } },
      ],
      power_level_content_override: {
        events_default: ADMIN_LEVEL,
        events: { [ANNOUNCEMENT_EVENT]: ADMIN_LEVEL, [EventType.Reaction]: 0 },
        invite: ADMIN_LEVEL,
      },
    });
    return room_id;
  }

  async searchPublic(term: string): Promise<PublicRoomHit[]> {
    const res = await this.mx.publicRooms({ limit: 30, filter: { generic_search_term: term.trim() } });
    return res.chunk.map((r) => ({
      roomId: r.room_id,
      name: r.name ?? r.canonical_alias ?? r.room_id,
      topic: r.topic,
      members: r.num_joined_members,
      alias: r.canonical_alias,
    }));
  }

  async join(roomIdOrAlias: string): Promise<string> {
    const room = await this.mx.joinRoom(roomIdOrAlias);
    return room.roomId;
  }

  /** Sends a join request for an invite-link room. The server enforces knock rules. */
  async requestToJoin(roomId: string, reason?: string): Promise<void> {
    this.knocked.add(roomId);
    await this.mx.knockRoom(roomId, reason ? { reason } : undefined);
  }

  /** Accepts an invite we were waiting for (after knocking) automatically. */
  private onMyMembership = (room: Room, membership: string): void => {
    if (membership === "invite" && this.knocked.has(room.roomId)) {
      this.knocked.delete(room.roomId);
      void this.mx.joinRoom(room.roomId).catch(() => undefined);
    }
    this.notify();
  };

  joinRequests(roomId: string): JoinRequest[] {
    const room = this.mx.getRoom(roomId);
    if (!room) return [];
    return room.getMembersWithMembership("knock").map((m) => ({
      userId: m.userId,
      displayName: m.name,
      reason: m.events.member?.getContent().reason,
    }));
  }

  async loadMembers(roomId: string): Promise<void> {
    await this.mx.getRoom(roomId)?.loadMembersIfNeeded();
    this.notify();
  }

  members(roomId: string): { userId: string; displayName: string; powerLevel: number }[] {
    const room = this.mx.getRoom(roomId);
    if (!room) return [];
    return room
      .getJoinedMembers()
      .map((m) => ({ userId: m.userId, displayName: m.name, powerLevel: this.powerLevel(roomId, m.userId) }))
      .sort((a, b) => b.powerLevel - a.powerLevel || a.displayName.localeCompare(b.displayName));
  }

  async approve(roomId: string, userId: string): Promise<void> {
    await this.mx.invite(roomId, userId);
  }

  async reject(roomId: string, userId: string): Promise<void> {
    await this.mx.kick(roomId, userId, "Заявку відхилено");
  }

  async invite(roomId: string, userId: string): Promise<void> {
    await this.mx.invite(roomId, userId);
  }

  async leave(roomId: string): Promise<void> {
    await this.mx.leave(roomId);
  }

  async markRead(roomId: string): Promise<void> {
    const room = this.mx.getRoom(roomId);
    const events = room?.getLiveTimeline().getEvents() ?? [];
    const last = [...events].reverse().find((e) => !e.status && e.getId()?.startsWith("$"));
    if (last) await this.mx.sendReadReceipt(last).catch(() => undefined);
  }

  // --------------------------------------------------------------- timeline

  async loadOlder(roomId: string, limit = 30): Promise<boolean> {
    const room = this.mx.getRoom(roomId);
    if (!room) return false;
    const before = room.getLiveTimeline().getEvents().length;
    await this.mx.scrollback(room, limit);
    return room.getLiveTimeline().getEvents().length > before;
  }

  messages(roomId: string): Message[] {
    const room = this.mx.getRoom(roomId);
    if (!room) return [];
    const events = [...room.getLiveTimeline().getEvents(), ...room.getPendingEvents()];
    const byId = new Map<string, MatrixEvent>();
    for (const e of events) {
      const id = e.getId();
      if (id) byId.set(id, e);
    }
    // aggregate reactions + edits
    const reactions = new Map<string, Map<string, { count: number; mine?: string }>>();
    const edits = new Map<string, MatrixEvent>();
    for (const e of events) {
      if (e.isRedacted()) continue;
      const rel = e.getRelation();
      if (!rel?.event_id) continue;
      if (e.getType() === EventType.Reaction && rel.rel_type === RelationType.Annotation && rel.key) {
        const forEvent = reactions.get(rel.event_id) ?? new Map();
        const r = forEvent.get(rel.key) ?? { count: 0 };
        r.count++;
        if (e.getSender() === this.userId) r.mine = e.getId() ?? undefined;
        forEvent.set(rel.key, r);
        reactions.set(rel.event_id, forEvent);
      } else if (rel.rel_type === RelationType.Replace && e.getSender() === byId.get(rel.event_id)?.getSender()) {
        edits.set(rel.event_id, e);
      }
    }
    const kind = this.roomKind(room);
    const out: Message[] = [];
    for (const e of events) {
      const type = e.getType();
      const isMsg = type === EventType.RoomMessage || type === ANNOUNCEMENT_EVENT || type === EventType.RoomMessageEncrypted;
      if (!isMsg || e.isRedacted()) continue;
      if (e.getRelation()?.rel_type === RelationType.Replace) continue;
      const id = e.getId() ?? e.getTxnId() ?? "";
      const edit = edits.get(id);
      const content = edit ? { ...e.getContent(), ...(edit.getContent()["m.new_content"] ?? {}) } : e.getContent();
      let msgKind: Message["kind"] = "text";
      let body = typeof content.body === "string" ? content.body : "";
      let image: ImageInfo | undefined;
      if (e.isDecryptionFailure() || type === EventType.RoomMessageEncrypted) {
        msgKind = "undecryptable";
        body = "";
      } else if (type === ANNOUNCEMENT_EVENT) {
        // Encrypted rooms hide the event type from the server, so we also check
        // the sender's power level here before treating it as an announcement.
        msgKind = this.powerLevel(roomId, e.getSender() ?? "") >= ADMIN_LEVEL ? "announcement" : "text";
      } else if (content.msgtype === MsgType.Image) {
        msgKind = "image";
        image = {
          url: content.url,
          file: content.file,
          mimetype: content.info?.mimetype,
          w: content.info?.w,
          h: content.info?.h,
          size: content.info?.size,
          name: body || "image",
        };
      } else if (content.msgtype !== MsgType.Text && content.msgtype !== MsgType.Notice && content.msgtype !== MsgType.Emote) {
        msgKind = "unsupported";
      }
      if (kind === "channel" && msgKind === "text" && this.powerLevel(roomId, e.getSender() ?? "") >= ADMIN_LEVEL) {
        msgKind = "announcement";
      }
      const replyId = e.replyEventId;
      let replyTo: Message["replyTo"];
      if (replyId) {
        const target = byId.get(replyId);
        replyTo = {
          id: replyId,
          senderName: target?.sender?.name ?? target?.getSender() ?? "",
          body: target ? previewText(target) : "…",
        };
        body = stripReplyFallback(body);
      }
      const r = reactions.get(id);
      const reactionList: ReactionSummary[] = r
        ? [...r.entries()].map(([key, v]) => ({ key, count: v.count, mine: !!v.mine, myEventId: v.mine }))
        : [];
      out.push({
        id,
        roomId,
        sender: e.getSender() ?? "",
        senderName: e.sender?.name ?? e.getSender() ?? "",
        ts: e.getTs(),
        kind: msgKind,
        body,
        image,
        replyTo,
        reactions: reactionList,
        edited: !!edit,
        pending: !!e.status && e.status !== EventStatus.SENT,
        failed: e.status === EventStatus.NOT_SENT,
        encrypted: e.isEncrypted(),
        forwarded: !!content[FORWARDED_KEY],
      });
    }
    return out;
  }

  async sendText(roomId: string, text: string, replyToId?: string): Promise<string> {
    const content: Record<string, unknown> = { msgtype: MsgType.Text, body: text };
    if (replyToId) content["m.relates_to"] = { "m.in_reply_to": { event_id: replyToId } };
    const res = await this.mx.sendEvent(roomId, EventType.RoomMessage, content as never);
    return res.event_id;
  }

  async sendAnnouncement(roomId: string, text: string): Promise<string> {
    const res = await this.mx.sendEvent(roomId, ANNOUNCEMENT_EVENT as never, { body: text } as never);
    return res.event_id;
  }

  async edit(roomId: string, eventId: string, text: string): Promise<void> {
    await this.mx.sendEvent(roomId, EventType.RoomMessage, {
      msgtype: MsgType.Text,
      body: `* ${text}`,
      "m.new_content": { msgtype: MsgType.Text, body: text },
      "m.relates_to": { rel_type: RelationType.Replace, event_id: eventId },
    } as never);
  }

  async remove(roomId: string, eventId: string): Promise<void> {
    await this.mx.redactEvent(roomId, eventId);
  }

  async react(roomId: string, eventId: string, key: string): Promise<void> {
    const existing = this.messages(roomId).find((m) => m.id === eventId)?.reactions.find((r) => r.key === key);
    if (existing?.myEventId) {
      await this.mx.redactEvent(roomId, existing.myEventId);
      return;
    }
    await this.mx.sendEvent(roomId, EventType.Reaction, {
      "m.relates_to": { rel_type: RelationType.Annotation, event_id: eventId, key },
    } as never);
  }

  /** Retries messages that failed to send (e.g. while offline). */
  async retryFailed(roomId: string): Promise<void> {
    const room = this.mx.getRoom(roomId);
    if (!room) return;
    for (const e of room.getPendingEvents()) {
      if (e.status === EventStatus.NOT_SENT) await this.mx.resendEvent(e, room);
    }
  }

  async setArchived(roomId: string, archived: boolean): Promise<void> {
    if (archived) await this.mx.setRoomTag(roomId, ARCHIVE_TAG, {});
    else await this.mx.deleteRoomTag(roomId, ARCHIVE_TAG);
  }

  /** Pinned messages are room state: the server enforces who may pin (power levels). */
  async setPinned(roomId: string, eventId: string, pinned: boolean): Promise<void> {
    const current = this.chat(roomId)?.pinned ?? [];
    const next = pinned ? [eventId, ...current.filter((x) => x !== eventId)] : current.filter((x) => x !== eventId);
    await this.mx.sendStateEvent(roomId, EventType.RoomPinnedEvents, { pinned: next } as never, "");
  }

  /**
   * Forwards a message. Text is re-sent; for E2EE photos the same ciphertext is
   * referenced with its key, inside the (encrypted) new message.
   */
  async forward(fromRoomId: string, eventId: string, toRoomId: string): Promise<string> {
    const room = this.mx.getRoom(fromRoomId);
    const ev =
      room?.findEventById(eventId) ??
      [...(room?.getLiveTimeline().getEvents() ?? []), ...(room?.getPendingEvents() ?? [])].find((e) => e.getId() === eventId);
    if (!ev || ev.isDecryptionFailure()) throw new Error("message not available");
    const c = ev.getContent();
    const toEncrypted = !!this.mx.getRoom(toRoomId)?.hasEncryptionStateEvent();
    if (c.msgtype === MsgType.Image && c.file && !toEncrypted) {
      // Never leak an E2EE file key into an unencrypted room.
      throw new Error("an encrypted photo can't be forwarded to a public room");
    }
    const base =
      ev.getType() === ANNOUNCEMENT_EVENT
        ? { msgtype: MsgType.Text, body: c.body }
        : c.msgtype === MsgType.Image
          ? { msgtype: MsgType.Image, body: c.body, info: c.info, url: c.url, file: c.file }
          : { msgtype: MsgType.Text, body: stripReplyFallback(String(c.body ?? "")) };
    const res = await this.mx.sendEvent(toRoomId, EventType.RoomMessage, {
      ...base,
      [FORWARDED_KEY]: { from: ev.getSender() },
    } as never);
    return res.event_id;
  }

  /**
   * Full-text search ON THE DEVICE over decrypted history that is loaded
   * locally. The server never sees E2EE text, so it can't search it.
   */
  searchMessages(term: string): SearchHit[] {
    const q = term.trim().toLocaleLowerCase("uk");
    if (q.length < 2) return [];
    const hits: SearchHit[] = [];
    for (const ch of [...this.chats(), ...this.chats({ archived: true })]) {
      if (ch.membership !== "join") continue;
      for (const m of this.messages(ch.id)) {
        if (m.body && m.body.toLocaleLowerCase("uk").includes(q)) hits.push({ roomId: ch.id, roomName: ch.name, message: m });
      }
    }
    return hits.sort((a, b) => b.message.ts - a.message.ts).slice(0, 50);
  }

  // ------------------------------------------------------------------ media

  /**
   * Uploads an image. In E2EE rooms the bytes are encrypted on the device
   * (AES-CTR, Matrix attachment spec) before upload; the server stores ciphertext.
   */
  async sendImage(
    roomId: string,
    data: Uint8Array,
    opts: { mimetype: string; name: string; w?: number; h?: number },
  ): Promise<string> {
    const room = this.mx.getRoom(roomId);
    const encrypted = !!room?.hasEncryptionStateEvent();
    const info = { mimetype: opts.mimetype, size: data.byteLength, w: opts.w, h: opts.h };
    let content: Record<string, unknown>;
    if (encrypted) {
      const plain = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
      const enc = await encryptAttachment(plain);
      const up = await this.mx.uploadContent(new Blob([enc.data], { type: "application/octet-stream" }), {
        type: "application/octet-stream",
        includeFilename: false,
      });
      content = { msgtype: MsgType.Image, body: opts.name, info, file: { ...enc.info, url: up.content_uri } };
    } else {
      const blob = new Blob([data as BlobPart], { type: opts.mimetype });
      const up = await this.mx.uploadContent(blob, { type: opts.mimetype, name: opts.name });
      content = { msgtype: MsgType.Image, body: opts.name, info, url: up.content_uri };
    }
    const res = await this.mx.sendEvent(roomId, EventType.RoomMessage, content as never);
    return res.event_id;
  }

  /** Downloads (and, for E2EE rooms, decrypts on device) an image's bytes. */
  downloadImage(image: ImageInfo): Promise<Uint8Array> {
    const mxc = image.file?.url ?? image.url;
    if (!mxc) return Promise.reject(new Error("no media url"));
    const cached = this.mediaCache.get(mxc);
    if (cached) return cached;
    const p = (async () => {
      const raw = await this.fetchMedia(mxc);
      if (image.file) {
        const plain = await decryptAttachment(raw, image.file as IEncryptedFile);
        return new Uint8Array(plain);
      }
      return new Uint8Array(raw);
    })();
    p.catch(() => this.mediaCache.delete(mxc));
    this.mediaCache.set(mxc, p);
    return p;
  }

  /** Raw (possibly encrypted) bytes from the authenticated media API. */
  async fetchMedia(mxc: string): Promise<ArrayBuffer> {
    const url = this.mx.mxcUrlToHttp(mxc, undefined, undefined, undefined, false, true, true);
    if (!url) throw new Error("bad mxc");
    const res = await fetch(url, { headers: { Authorization: `Bearer ${this.session.accessToken}` } });
    if (!res.ok) throw new Error(`media ${res.status}`);
    return res.arrayBuffer();
  }

  // ---------------------------------------------------------- moderation

  async setRole(roomId: string, userId: string, level: number): Promise<void> {
    await this.mx.setPowerLevel(roomId, userId, level);
  }

  async ban(roomId: string, userId: string, reason?: string): Promise<void> {
    await this.mx.ban(roomId, userId, reason);
  }

  async report(roomId: string, eventId: string, reason: string): Promise<void> {
    await this.mx.reportEvent(roomId, eventId, -100, reason);
  }

  inviteLink(roomId: string): string {
    return makeInviteLink(roomId);
  }

  /** Membership + admin actions recorded as room state (the admin log). */
  adminLog(roomId: string): { ts: number; actor: string; text: string }[] {
    const room = this.mx.getRoom(roomId);
    if (!room) return [];
    return room
      .getLiveTimeline()
      .getEvents()
      .filter((e) => e.isState())
      .map((e) => ({ ts: e.getTs(), actor: e.sender?.name ?? e.getSender() ?? "", text: describeState(e) }))
      .filter((x) => x.text)
      .reverse();
  }
}

function encryptionState() {
  return { type: EventType.RoomEncryption, state_key: "", content: { algorithm: "m.megolm.v1.aes-sha2" } };
}

function previewText(ev: MatrixEvent): string {
  if (ev.isDecryptionFailure() || ev.getType() === EventType.RoomMessageEncrypted) return "🔒";
  const c = ev.getContent();
  if (c.msgtype === MsgType.Image) return "📷";
  return stripReplyFallback(String(c.body ?? ""));
}

function stripReplyFallback(body: string): string {
  if (!body.startsWith("> ")) return body;
  const lines = body.split("\n");
  let i = 0;
  while (i < lines.length && lines[i]!.startsWith("> ")) i++;
  if (lines[i] === "") i++;
  return lines.slice(i).join("\n");
}

function describeState(e: MatrixEvent): string {
  const c = e.getContent();
  const prev = e.getPrevContent();
  switch (e.getType()) {
    case EventType.RoomMember: {
      const who = c.displayname ?? e.getStateKey();
      if (c.membership === prev.membership) return "";
      const map: Record<string, string> = {
        join: `${who} приєднується`,
        invite: `${who} запрошено`,
        knock: `${who} подає заявку`,
        leave: prev.membership === "knock" ? `заявку ${who} відхилено` : `${who} виходить`,
        ban: `${who} заблоковано`,
      };
      return map[c.membership as string] ?? "";
    }
    case EventType.RoomPowerLevels:
      return "змінено ролі";
    case EventType.RoomName:
      return `назва: ${c.name ?? ""}`;
    case EventType.RoomJoinRules:
      return `правила вступу: ${c.join_rule}`;
    case EventType.RoomEncryption:
      return "увімкнено наскрізне шифрування";
    default:
      return "";
  }
}
