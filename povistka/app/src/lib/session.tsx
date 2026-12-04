import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type ComponentType, type ReactNode } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { login as coreLogin, PovistkaClient, type IncomingNotice, type Session } from "@povistka/core";
import { kv } from "./storage";
import { DEFAULT_HOMESERVER } from "./config";

type Status = "loading" | "signedOut" | "starting" | "ready" | "error";

interface SessionCtx {
  status: Status;
  client: PovistkaClient | null;
  error?: string;
  signIn: (baseUrl: string, username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  notice: IncomingNotice | null;
  dismissNotice: () => void;
  /** Room currently on screen — no banner for it. */
  setActiveRoom: (roomId: string | null) => void;
}

const Ctx = createContext<SessionCtx | null>(null);

function cryptoPrefix(s: Session) {
  return `povistka-${s.userId}-${s.deviceId}`;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [client, setClient] = useState<PovistkaClient | null>(null);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<IncomingNotice | null>(null);
  const activeRoom = useRef<string | null>(null);

  const startWith = useCallback(async (s: Session) => {
    setStatus("starting");
    const c = new PovistkaClient(s);
    try {
      await c.start({ cryptoDbPrefix: cryptoPrefix(s) });
    } catch (e) {
      c.stop();
      const msg = String((e as Error).message ?? e);
      if (/M_UNKNOWN_TOKEN|401/.test(msg)) {
        // Session was revoked from another device.
        await kv.del("session");
        setStatus("signedOut");
        return;
      }
      setError(msg);
      setStatus("error");
      return;
    }
    c.onIncoming((n) => {
      if (n.roomId === activeRoom.current) return;
      setNotice(n);
      showSystemNotification(n);
    });
    setClient(c);
    setStatus("ready");
  }, []);

  useEffect(() => {
    void (async () => {
      const raw = await kv.get("session");
      if (!raw) return setStatus("signedOut");
      await startWith(JSON.parse(raw) as Session);
    })();
  }, [startWith]);

  const signIn = useCallback(
    async (baseUrl: string, username: string, password: string) => {
      const s = await coreLogin(baseUrl || DEFAULT_HOMESERVER, username, password, `Повістка (${Platform.OS})`);
      await kv.set("session", JSON.stringify(s));
      await startWith(s);
    },
    [startWith],
  );

  const signOut = useCallback(async () => {
    try {
      await client?.logout();
    } catch {
      // token may already be revoked; still wipe locally
    }
    client?.stop();
    await kv.del("session");
    setClient(null);
    setStatus("signedOut");
  }, [client]);

  return (
    <Ctx.Provider
      value={{
        status,
        client,
        error,
        signIn,
        signOut,
        notice,
        dismissNotice: () => setNotice(null),
        setActiveRoom: (id) => {
          activeRoom.current = id;
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useSession(): SessionCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("SessionProvider missing");
  return v;
}

export function useClient(): PovistkaClient {
  const { client } = useSession();
  if (!client) throw new Error("not signed in");
  return client;
}

/** Re-renders when anything in the client changes; `select` runs on every render. */
export function useClientState<T>(select: (c: PovistkaClient) => T): T {
  const client = useClient();
  const [, bump] = useReducer((x: number) => x + 1, 0);
  useEffect(() => client.subscribe(bump), [client]);
  return select(client);
}

function showSystemNotification(n: IncomingNotice) {
  // Web only for now; native push comes with the push gateway (ROADMAP stage 2).
  if (Platform.OS !== "web" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted" || document.visibilityState === "visible") return;
  // Never include message text: "Олена · нове повідомлення".
  new Notification(`${n.senderName}`, { body: "нове повідомлення", tag: n.roomId });
}

/**
 * Screens that need a running client render a splash until it is ready
 * (cold start on a deep link such as /chat/<id>).
 */
export function authed<P extends object>(Screen: ComponentType<P>): ComponentType<P> {
  function Authed(props: P) {
    const { client } = useSession();
    if (!client) return <Splash />;
    return <Screen {...props} />;
  }
  Authed.displayName = `authed(${Screen.displayName ?? Screen.name})`;
  return Authed;
}

function Splash() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#F0A93B" />
    </View>
  );
}
