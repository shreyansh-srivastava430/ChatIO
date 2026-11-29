import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';

export const ConnectionStatusToast = () => {
  const { isConnected } = useSocket();
  const [prevConnected, setPrevConnected] = useState(isConnected);
  const [visible, setVisible] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    if (prevConnected && !isConnected) {
      // Went offline
      setVisible(true);
      setShowReconnected(false);
    } else if (!prevConnected && isConnected) {
      // Came back online
      setShowReconnected(true);
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setShowReconnected(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
    setPrevConnected(isConnected);
  }, [isConnected]);

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 px-4 py-2.5 rounded-full shadow-xl text-sm font-medium text-white transition-all duration-300 ${
        showReconnected
          ? 'bg-emerald-600 shadow-emerald-500/30'
          : 'bg-rose-600 shadow-rose-500/30'
      }`}
    >
      {showReconnected ? (
        <>
          <Wifi className="w-4 h-4" />
          <span>Back online!</span>
        </>
      ) : (
        <>
          <WifiOff className="w-4 h-4 animate-pulse" />
          <span>Connection lost — reconnecting…</span>
        </>
      )}
    </div>
  );
};

export default ConnectionStatusToast;

