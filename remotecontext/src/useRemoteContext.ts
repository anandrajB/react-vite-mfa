import { useEffect, useState, useCallback } from 'react';
import { useRemoteContextBus } from './RemoteContextProvider';

// coming here new 
/**
 * Hook to subscribe to and publish remote context
 */
export function useRemoteContext<T = unknown>(
    channel: string,
    initialValue: T | null = null,
    source: string = 'unknown',
    replayLast: boolean = true
): [T | null, (newValue: T) => void] {
    const bus = useRemoteContextBus();

    const [value, setValue] = useState<T | null>(() => {
        const busState = bus.getState<T>(channel);
        return busState !== undefined ? busState : initialValue;
    });

    useEffect(() => {
        const unsubscribe = bus.subscribe<T>(
            channel,
            (payload: T) => {
                setValue(payload);
            },
            { source, replayLast }
        );

        return unsubscribe;
    }, [bus, channel, source, replayLast]);

    const publish = useCallback(
        (newValue: T) => {
            bus.publish<T>(channel, newValue, source);
            setValue(newValue);
        },
        [bus, channel, source]
    );

    return [value, publish];
}

/**
 * Hook to only subscribe to remote context (read-only)
 */
export function useRemoteContextSubscribe<T = unknown>(
    channel: string,
    initialValue: T | null = null,
    replayLast: boolean = true
): T | null {
    const bus = useRemoteContextBus();

    const [value, setValue] = useState<T | null>(() => {
        const busState = bus.getState<T>(channel);
        return busState !== undefined ? busState : initialValue;
    });

    useEffect(() => {
        const unsubscribe = bus.subscribe<T>(
            channel,
            (payload: T) => {
                setValue(payload);
            },
            { source: 'subscriber', replayLast }
        );

        return unsubscribe;
    }, [bus, channel, replayLast]);

    return value;
}

/**
 * Hook to only publish to remote context (write-only)
 */
export function useRemoteContextPublish<T = unknown>(
    channel: string,
    source: string = 'unknown'
): (value: T) => void {
    const bus = useRemoteContextBus();

    return useCallback(
        (value: T) => {
            bus.publish<T>(channel, value, source);
        },
        [bus, channel, source]
    );
}

export default useRemoteContext;