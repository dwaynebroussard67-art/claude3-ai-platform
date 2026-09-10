'use client';

import { useState, useEffect, useCallback } from 'react';
import { Activity, Cpu, Zap, TrendingUp, Database, Clock } from 'lucide-react';

interface HealthInfo {
  ok: boolean;
  database: 'connected' | 'error' | 'unconfigured';
  anthropicKeyConfigured: boolean;
  claudeModel: string;
  uptimeSeconds: number;
  memoryUsageMb: number;
}

interface ActivityItem {
  type: 'conversation' | 'evolution' | 'constraint';
  action: string;
  time: string;
}

interface DashboardState {
  health: HealthInfo | null;
  totalConversations: number;
  evolvedSolutions: number;
  solvedProblems: number;
  recentActivity: ActivityItem[];
  loading: boolean;
}

const FEATURE_STYLES: Record<string, { card: string; dot: string; label: string }> = {
  blue: { card: 'bg-blue-500/20 border-blue-500/50', dot: 'bg-blue-400', label: 'text-blue-400' },
  green: { card: 'bg-green-500/20 border-green-500/50', dot: 'bg-green-400', label: 'text-green-400' },
  purple: { card: 'bg-purple-500/20 border-purple-500/50', dot: 'bg-purple-400', label: 'text-purple-400' },
  orange: { card: 'bg-orange-500/20 border-orange-500/50', dot: 'bg-orange-400', label: 'text-orange-400' },
  cyan: { card: 'bg-cyan-500/20 border-cyan-500/50', dot: 'bg-cyan-400', label: 'text-cyan-400' },
  yellow: { card: 'bg-yellow-500/20 border-yellow-500/50', dot: 'bg-yellow-400', label: 'text-yellow-400' },
  pink: { card: 'bg-pink-500/20 border-pink-500/50', dot: 'bg-pink-400', label: 'text-pink-400' },
  indigo: { card: 'bg-indigo-500/20 border-indigo-500/50', dot: 'bg-indigo-400', label: 'text-indigo-400' },
};

function timeAgo(date: string | Date): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export function SystemDashboard() {
  const [state, setState] = useState<DashboardState>({
    health: null,
    totalConversations: 0,
    evolvedSolutions: 0,
    solvedProblems: 0,
    recentActivity: [],
    loading: true,
  });

  const loadMetrics = useCallback(async () => {
    try {
      const [healthRes, conversationsRes, solutionsRes, problemsRes] = await Promise.allSettled([
        fetch('/api/health').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/conversation').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/genetic/evolve?limit=5').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/constraint/solve?limit=5').then((r) => (r.ok ? r.json() : null)),
      ]);

      const health = healthRes.status === 'fulfilled' ? healthRes.value : null;
      const conversations =
        conversationsRes.status === 'fulfilled' && conversationsRes.value
          ? conversationsRes.value.conversations || []
          : [];
      const solutions =
        solutionsRes.status === 'fulfilled' && solutionsRes.value
          ? solutionsRes.value.solutions || []
          : [];
      const problems =
        problemsRes.status === 'fulfilled' && problemsRes.value
          ? problemsRes.value.problems || []
          : [];

      const recentActivity: ActivityItem[] = [
        ...conversations.slice(0, 2).map((c: any) => ({
          type: 'conversation' as const,
          action: `Chat session: ${c.title || 'Conversation'}`,
          time: timeAgo(c.createdAt || c.updatedAt),
        })),
        ...solutions.slice(0, 2).map((s: any) => ({
          type: 'evolution' as const,
          action: `Genetic evolution: ${(s.fitness * 100).toFixed(1)}% fitness`,
          time: timeAgo(s.createdAt),
        })),
        ...problems.slice(0, 2).map((p: any) => ({
          type: 'constraint' as const,
          action: `${p.name} ${p.isSolved ? 'solved' : 'attempted'}`,
          time: timeAgo(p.createdAt),
        })),
      ]
        .sort((a, b) => a.time.localeCompare(b.time))
        .slice(0, 4);

      setState({
        health,
        totalConversations: conversations.length,
        evolvedSolutions: solutions.length,
        solvedProblems: problems.filter((p: any) => p.isSolved).length,
        recentActivity,
        loading: false,
      });
    } catch (error) {
      console.error('Failed to load metrics:', error);
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    // Initial load via timer callback, then poll on an interval.
    const initial = setTimeout(() => {
      loadMetrics();
    }, 0);
    const interval = setInterval(() => {
      loadMetrics();
    }, 5000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [loadMetrics]);

  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const dbLabel =
    state.health?.database === 'connected'
      ? 'Connected'
      : state.health?.database === 'error'
        ? 'Error'
        : 'In-Memory';

  const activeFeatures = [
    { name: 'Claude AI', status: true, color: 'blue' },
    { name: 'Genetic Programming', status: true, color: 'green' },
    { name: 'Constraint Solving', status: true, color: 'purple' },
    { name: 'Neuro-Symbolic', status: true, color: 'orange' },
    { name: 'Reactive Streams', status: true, color: 'cyan' },
    { name: 'Self-Adaptation', status: true, color: 'yellow' },
    { name: 'Event Processing', status: true, color: 'pink' },
    { name: 'Knowledge Base', status: true, color: 'indigo' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <div className="flex items-center space-x-3 mb-4">
          <Activity className="w-8 h-8 text-indigo-400" />
          <h2 className="text-2xl font-bold text-white">System Dashboard</h2>
        </div>
        <p className="text-gray-300">
          Live monitoring and metrics for the AI system. Track performance, resource usage,
          and system health.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-lg rounded-2xl border border-blue-500/30 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Cpu className="w-8 h-8 text-blue-400" />
            <div className="text-blue-400 text-sm font-semibold">SYSTEM</div>
          </div>
          <div className="text-white text-4xl font-bold mb-2">
            {state.health ? `${state.health.memoryUsageMb} MB` : '—'}
          </div>
          <div className="text-gray-300">Memory (RSS)</div>
        </div>

        <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-lg rounded-2xl border border-green-500/30 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 text-green-400" />
            <div className="text-green-400 text-sm font-semibold">EVOLUTION</div>
          </div>
          <div className="text-white text-4xl font-bold mb-2">
            {state.evolvedSolutions}
          </div>
          <div className="text-gray-300">Solutions Evolved</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-2xl border border-purple-500/30 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Database className="w-8 h-8 text-purple-400" />
            <div className="text-purple-400 text-sm font-semibold">CONSTRAINTS</div>
          </div>
          <div className="text-white text-4xl font-bold mb-2">
            {state.solvedProblems}
          </div>
          <div className="text-gray-300">Problems Solved</div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-6">Performance Metrics</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-300 flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>System Uptime</span>
              </span>
              <span className="text-white font-bold">
                {state.health ? formatUptime(state.health.uptimeSeconds) : '—'}
              </span>
            </div>
            <div className="bg-white/10 rounded-full h-2 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-cyan-500 h-full w-full" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-300">Database</span>
              <span className="text-white font-bold">{dbLabel}</span>
            </div>
            <div className="bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full ${
                  state.health?.database === 'connected'
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500 w-full'
                    : state.health?.database === 'error'
                      ? 'bg-gradient-to-r from-red-500 to-orange-500 w-1/3'
                      : 'bg-gradient-to-r from-yellow-500 to-orange-500 w-2/3'
                }`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-300">Anthropic API Key</span>
              <span className="text-white font-bold">
                {state.health?.anthropicKeyConfigured ? 'Configured' : 'Not Set'}
              </span>
            </div>
            <div className="bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full ${
                  state.health?.anthropicKeyConfigured
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500 w-full'
                    : 'bg-gradient-to-r from-yellow-500 to-orange-500 w-1/3'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Self-Adaptive Parameters */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-6 flex items-center space-x-2">
          <Zap className="w-6 h-6 text-yellow-400" />
          <span>Self-Adaptive Parameters</span>
        </h3>

        <div className="space-y-4">
          {[
            { name: 'Mutation Rate', value: 0.15, optimal: 0.1 },
            { name: 'Learning Rate', value: 0.08, optimal: 0.1 },
            { name: 'Exploration Rate', value: 0.25, optimal: 0.2 },
            { name: 'Batch Size', value: 32, optimal: 32, max: 100 },
          ].map((param) => (
            <div key={param.name}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">{param.name}</span>
                <span className="text-white font-bold">{param.value}</span>
              </div>
              <div className="bg-white/10 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    Math.abs(param.value - param.optimal) < 0.05
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                      : 'bg-gradient-to-r from-yellow-500 to-orange-500'
                  }`}
                  style={{
                    width: `${(param.value / (param.max || 1)) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Features */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-6">Active Features</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {activeFeatures.map((feature) => {
            const styles = FEATURE_STYLES[feature.color];
            return (
              <div
                key={feature.name}
                className={`${styles.card} rounded-lg p-4`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-2 h-2 rounded-full ${styles.dot} ${feature.status ? 'animate-pulse' : ''}`} />
                  <div className={`${styles.label} text-xs font-semibold`}>
                    {feature.status ? 'ACTIVE' : 'INACTIVE'}
                  </div>
                </div>
                <div className="text-white font-semibold text-sm">{feature.name}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-4">Recent Activity</h3>

        {state.loading ? (
          <div className="text-gray-400">Loading activity…</div>
        ) : state.recentActivity.length === 0 ? (
          <div className="text-gray-400">
            No activity yet. Run an evolution, solve a problem, or start a chat to see it here.
          </div>
        ) : (
          <div className="space-y-3">
            {state.recentActivity.map((activity, index) => (
              <div
                key={index}
                className="bg-white/5 rounded-lg p-3 flex items-center justify-between hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      activity.type === 'conversation'
                        ? 'bg-cyan-400'
                        : activity.type === 'evolution'
                          ? 'bg-green-400'
                          : 'bg-purple-400'
                    }`}
                  />
                  <div className="text-white">{activity.action}</div>
                </div>
                <div className="text-gray-400 text-sm">{activity.time}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
