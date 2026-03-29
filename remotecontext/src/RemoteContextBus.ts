/**
 * Interfaces for the Remote Context Bus
 */

export interface MessageMetadata {
  id: string;
  source: string;
  timestamp: number;
}

export interface Message<T = any> extends MessageMetadata {
  payload: T;
}

export interface SubscriberInfo {
  callback: (payload: any, metadata: MessageMetadata) => void;
  source: string;
  timestamp: number;
}

export interface SubscribeOptions {
  source?: string;
  replayLast?: boolean;
}

export interface RemoteContextBus {
  subscribe: <T = any>(
    channel: string,
    callback: (payload: T, metadata: MessageMetadata) => void,
    options?: SubscribeOptions
  ) => () => void;
  publish: <T = any>(channel: string, payload: T, source?: string) => void;
  getState: <T = any>(channel: string) => T | undefined;
  getHistory: (channel: string) => Message[];
  getChannels: () => string[];
  getSubscriberCount: (channel: string) => number;
  getDetailedSubscribers: (channel: string) => Array<{ id: string; source: string; timestamp: number }>;
  setDebugMode: (enabled: boolean) => void;
  clear: () => void;
}

/**
 * createRemoteContextBus - Core pub/sub event bus for cross-bundle communication
 */
const createRemoteContextBus = (): RemoteContextBus => {
  const subscribers = new Map<string, Map<string, SubscriberInfo>>();
  const messageHistory = new Map<string, Message[]>();
  const stateStore = new Map<string, any>();
  let debugMode = false;
  const maxHistorySize = 10;

  const log = (...args: any[]): void => {
    if (debugMode) {
      console.log('[RemoteContextBus]', ...args);
    }
  };

  const subscribe: RemoteContextBus['subscribe'] = (
    channel,
    callback,
    options = { source: 'unknown', replayLast: true }
  ) => {
    const { source = 'unknown', replayLast = true } = options;

    if (!subscribers.has(channel)) {
      subscribers.set(channel, new Map());
    }

    const channelSubscribers = subscribers.get(channel)!;
    const subId = `${source}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    channelSubscribers.set(subId, {
      callback,
      source,
      timestamp: Date.now(),
    });

    if (channelSubscribers.size > 20) {
      console.warn(
        `[RemoteContextBus] Warning: Possible memory leak detected on channel "${channel}". ${channelSubscribers.size} subscribers detected.`
      );
    }

    log(`Subscribed to ${channel} (Source: ${source}, ID: ${subId})`);

    if (replayLast) {
      const lastValue = stateStore.get(channel);
      const history = messageHistory.get(channel);
      const lastMessage = history && history.length > 0 ? history[history.length - 1] : null;

      if (lastValue !== undefined) {
        const metadata: MessageMetadata = lastMessage
          ? { source: lastMessage.source, timestamp: lastMessage.timestamp, id: lastMessage.id }
          : { source: 'replayed', timestamp: Date.now(), id: 'replayed-initial' };
        
        // Use timeout to ensure the unsubscribe function is returned before the replay triggers
        setTimeout(() => callback(lastValue, metadata), 0);
      }
    }

    return () => {
      const currentSubscribers = subscribers.get(channel);
      if (currentSubscribers) {
        currentSubscribers.delete(subId);
        log(`Unsubscribed from ${channel} (ID: ${subId})`);
      }
    };
  };

  const publish: RemoteContextBus['publish'] = (channel, payload, source = 'unknown') => {
    log(`Publishing to ${channel} from ${source}:`, payload);

    stateStore.set(channel, payload);

    if (!messageHistory.has(channel)) {
      messageHistory.set(channel, []);
    }

    const history = messageHistory.get(channel)!;
    const message: Message = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
      payload,
      source,
      timestamp: Date.now(),
    };

    history.push(message);

    if (history.length > maxHistorySize) {
      history.shift();
    }

    const channelSubscribers = subscribers.get(channel);
    if (channelSubscribers && channelSubscribers.size > 0) {
      const metadata: MessageMetadata = { 
        source, 
        timestamp: message.timestamp, 
        id: message.id 
      };

      channelSubscribers.forEach((sub) => {
        try {
          sub.callback(payload, metadata);
        } catch (error) {
          console.error(`Error in subscriber callback for ${channel}:`, error);
        }
      });
    } else {
      log(`No subscribers for channel: ${channel}`);
    }
  };

  const getState = <T>(channel: string): T | undefined => stateStore.get(channel);

  const getHistory = (channel: string): Message[] => messageHistory.get(channel) || [];

  const getChannels = (): string[] => Array.from(subscribers.keys());

  const getSubscriberCount = (channel: string): number => {
    const count = subscribers.get(channel)?.size || 0;
    log(`Subscriber count for ${channel}:`, count);
    return count;
  };

  const getDetailedSubscribers = (channel: string) => {
    const channelSubscribers = subscribers.get(channel);
    if (!channelSubscribers) return [];
    return Array.from(channelSubscribers.entries()).map(([id, info]) => ({
      id,
      source: info.source,
      timestamp: info.timestamp,
    }));
  };

  const setDebugMode = (enabled: boolean): void => {
    debugMode = enabled;
    log(`Debug mode ${enabled ? 'enabled' : 'disabled'}`);
  };

  const clear = (): void => {
    subscribers.clear();
    messageHistory.clear();
    stateStore.clear();
    log('Bus cleared');
  };

  return {
    subscribe,
    publish,
    getState,
    getHistory,
    getChannels,
    getSubscriberCount,
    getDetailedSubscribers,
    setDebugMode,
    clear,
  };
};

/**
 * Singleton instance wrapper
 */
declare global {
  var __REMOTE_CONTEXT_BUS__: RemoteContextBus | undefined;
}

const getRemoteContextBus = (): RemoteContextBus => {
  if (typeof window !== 'undefined') {
    if (!window.__REMOTE_CONTEXT_BUS__) {
      window.__REMOTE_CONTEXT_BUS__ = createRemoteContextBus();
      console.log('[RemoteContextBus] Singleton initialized');
    }
    return window.__REMOTE_CONTEXT_BUS__;
  }
  return createRemoteContextBus();
};

export const remoteContextBus = getRemoteContextBus();
export default remoteContextBus;