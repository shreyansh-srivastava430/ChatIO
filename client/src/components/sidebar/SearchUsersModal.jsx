import React, { useState, useEffect } from 'react';
import { Search, X, Loader2, MessageSquarePlus } from 'lucide-react';
import { userService } from '../../services/userService';
import Avatar from '../common/Avatar';
import { useSocket } from '../../context/SocketContext';

export const SearchUsersModal = ({ isOpen, onClose, onSelectUser }) => {
  const { isUserOnline } = useSocket();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      return;
    }

    // Load initial suggested users when opened
    const loadDefaultUsers = async () => {
      setLoading(true);
      try {
        const res = await userService.getUsers();
        if (res.success) {
          setResults(res.users);
        }
      } catch (err) {
        console.error('Failed to load users:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDefaultUsers();
  }, [isOpen]);

  const handleSearch = async (val) => {
    setQuery(val);
    if (!val.trim()) {
      const res = await userService.getUsers();
      if (res.success) setResults(res.users);
      return;
    }

    setLoading(true);
    try {
      const res = await userService.searchUsers(val);
      if (res.success) {
        setResults(res.users);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            New Conversation
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-3 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-950/40">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* User Results List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/40">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
              <span className="text-xs">Searching users...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <p className="text-sm font-medium">No users found</p>
              <p className="text-xs mt-1">Try another search keyword</p>
            </div>
          ) : (
            results.map((u) => {
              const online = isUserOnline(u._id);
              return (
                <div
                  key={u._id}
                  onClick={() => onSelectUser(u._id)}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={u.profilePicture}
                      name={u.name}
                      size="md"
                      isOnline={online}
                      showStatus={true}
                    />
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {u.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {u.status || u.email}
                      </p>
                    </div>
                  </div>

                  <button
                    className="flex-shrink-0 ml-3 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg border border-indigo-200 dark:border-indigo-800/60 transition"
                  >
                    Chat
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchUsersModal;

