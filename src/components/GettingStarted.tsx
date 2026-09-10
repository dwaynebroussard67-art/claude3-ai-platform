'use client';

import { useState, useSyncExternalStore } from 'react';
import { X, BookOpen, Zap, CheckCircle } from 'lucide-react';

const FEATURE_COLORS: Record<string, string> = {
  blue: 'text-blue-400',
  green: 'text-green-400',
  purple: 'text-purple-400',
  orange: 'text-orange-400',
  indigo: 'text-indigo-400',
};

const emptySubscribe = () => () => {};

export function GettingStarted() {
  // Read localStorage without a setState-in-effect pattern:
  // useSyncExternalStore with a server snapshot of `false` avoids hydration mismatch.
  const hasSeenGuide = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return localStorage.getItem('hasSeenGettingStarted') !== null;
      } catch {
        return false;
      }
    },
    () => false
  );

  const [dismissed, setDismissed] = useState(false);

  if (hasSeenGuide || dismissed) return null;

  const handleClose = () => {
    try {
      localStorage.setItem('hasSeenGettingStarted', 'true');
    } catch {
      // localStorage unavailable (e.g. privacy mode) — just dismiss for this session
    }
    setDismissed(true);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900 rounded-2xl border border-white/20 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <BookOpen className="w-8 h-8 text-purple-400" />
              <h2 className="text-2xl font-bold text-white">Getting Started</h2>
            </div>
            <button
              onClick={handleClose}
              aria-label="Close getting started guide"
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Quick Setup */}
          <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <Zap className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-yellow-400 font-bold mb-2">Quick Setup Required</h3>
                <p className="text-white text-sm mb-2">
                  To use Claude AI features, add your Anthropic API key:
                </p>
                <ol className="text-white text-sm space-y-1 list-decimal list-inside">
                  <li>Get your API key from <a href="https://console.anthropic.com/" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">console.anthropic.com</a></li>
                  <li>Add it to your <code className="bg-black/30 px-2 py-1 rounded">.env</code> file</li>
                  <li>Restart the development server</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white mb-4">Features Overview</h3>

            <div className="space-y-3">
              {[
                {
                  title: 'Claude AI Chat',
                  description: 'Conversational AI powered by Claude with full context awareness',
                  color: 'blue',
                },
                {
                  title: 'Genetic Programming',
                  description: 'Evolve mathematical expressions and programs using evolutionary algorithms',
                  color: 'green',
                },
                {
                  title: 'Constraint Solver',
                  description: 'Solve complex CSP problems like Sudoku, N-Queens, and graph coloring',
                  color: 'purple',
                },
                {
                  title: 'Neuro-Symbolic AI',
                  description: 'Combine neural networks with symbolic reasoning and logic',
                  color: 'orange',
                },
                {
                  title: 'System Dashboard',
                  description: 'Monitor performance, metrics, and self-adaptive parameters in real-time',
                  color: 'indigo',
                },
              ].map((feature, index) => (
                <div
                  key={index}
                  className="bg-white/10 rounded-lg p-4 flex items-start space-x-3"
                >
                  <CheckCircle className={`w-5 h-5 ${FEATURE_COLORS[feature.color]} flex-shrink-0 mt-1`} />
                  <div>
                    <h4 className="text-white font-semibold mb-1">{feature.title}</h4>
                    <p className="text-gray-300 text-sm">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PWA Info */}
          <div className="mt-6 bg-purple-500/20 border border-purple-500/50 rounded-lg p-4">
            <h3 className="text-purple-400 font-bold mb-2">📱 Install as App</h3>
            <p className="text-white text-sm">
              This is a Progressive Web App! Install it on your phone for a native app experience:
            </p>
            <ul className="text-white text-sm mt-2 space-y-1 list-disc list-inside">
              <li>Tap browser menu (⋮) → “Install app”</li>
              <li>Launch from home screen</li>
              <li>Works offline once cached</li>
            </ul>
          </div>

          {/* Close Button */}
          <button
            onClick={handleClose}
            className="mt-6 w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl px-6 py-3 font-bold hover:shadow-lg transition-all"
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
}
