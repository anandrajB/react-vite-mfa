import React, { createContext, useContext, useEffect, useState } from 'react';
import remoteContextBus, { type RemoteContextBus } from './RemoteContextBus';
// coming here new
/**
 * React Context for Remote Context Bus
 */
const RemoteContext = createContext<RemoteContextBus | null>(null);

/**
 * Props for RemoteContextProvider
 */
interface RemoteContextProviderProps {
    children: React.ReactNode;
    debug?: boolean;
}

/**
 * RemoteContextProvider - Wraps the application to enable remote context
 */
export function RemoteContextProvider({ children, debug = false }: RemoteContextProviderProps) {
    const [bus] = useState<RemoteContextBus>(() => {
        remoteContextBus.setDebugMode(debug);
        return remoteContextBus;
    });

    useEffect(() => {
        // Update debug mode if it changes
        bus.setDebugMode(debug);
    }, [debug, bus]);

    return (
        <RemoteContext.Provider value={bus}>
            {children}
        </RemoteContext.Provider>
    );
}

/**
 * Hook to access the remote context bus
 * @returns {RemoteContextBus} The remote context bus instance
 */
export function useRemoteContextBus(): RemoteContextBus {
    const bus = useContext(RemoteContext);

    if (!bus) {
        // Fallback to global bus if provider not found
        // This allows micro-frontends to work independently
        return remoteContextBus;
    }

    return bus;
}

export default RemoteContextProvider;