import React from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Home } from 'lucide-react';

export const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50/50 via-slate-50 to-purple-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/20 p-4">
      <div className="text-center max-w-sm">
        <div className="w-20 h-20 rounded-3xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mx-auto mb-6">
          <MessageSquare className="w-10 h-10" />
        </div>
        <h1 className="text-6xl font-black text-indigo-600 dark:text-indigo-400 mb-2">404</h1>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Page Not Found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl shadow-md shadow-indigo-500/20 transition"
        >
          <Home className="w-4 h-4" />
          Go to ChatIO
        </Link>
      </div>
    </div>
  );
};

export default NotFound;

