'use client';

import { useState, useEffect } from 'react';
import { Activity, Cpu, Zap, TrendingUp, Database, Clock } from 'lucide-react';

export function SystemDashboard() {
  const [metrics, setMetrics] = useState({
    activeProcesses: 0,
    totalConversations: 0,
    evolvedSolutions: 0,
    solvedProblems: 0,
    uptime: 0,
    responseTime: 0,
  });

  useEffect(() => {
    loadMetrics();
    const interval = setInterval(loadMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadMetrics = async () => {
    try {
      // Simulate metrics - in production, fetch from actual API endpoints
      setMetrics({
        activeProcesses: Math.floor(Math.random() * 5) + 1,
        totalConversations: Math.floor(Math.random() * 20) + 5,
        evolvedSolutions: Math.floor(Math.random() * 50) + 10,
        solvedProblems: Math.floor(Math.random() * 30) + 5,
        uptime: Date.now() / 1000,
        responseTime: Math.random() * 500 + 100,
      });
    } catch (error) {
      console.error('Failed to load metrics:', error);
    }
  };

  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <div className="flex items-center space-x-3 mb-4">
          <Activity className="w-8 h-8 text-indigo-400" />
          <h2 className="text-2xl font-bold text-white">System Dashboard</h2>
        </div>
        <p className="text-gray-300">
          Real-time monitoring and metrics for the adaptive AI system. Track performance,
          resource usage, and system health.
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
            {metrics.activeProcesses}
          </div>
          <div className="text-gray-300">Active Processes</div>
        </div>

        <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-lg rounded-2xl border border-green-500/30 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 text-green-400" />
            <div className="text-green-400 text-sm font-semibold">EVOLUTION</div>
          </div>
          <div className="text-white text-4xl font-bold mb-2">
            {metrics.evolvedSolutions}
          </div>
          <div className="text-gray-300">Solutions Evolved</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-2xl border border-purple-500/30 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Database className="w-8 h-8 text-purple-400" />
            <div className="text-purple-400 text-sm font-semibold">CONSTRAINTS</div>
          </div>
          <div className="text-white text-4xl font-bold mb-2">
            {metrics.solvedProblems}
          </div>
          <div className="text-gray-300">Problems Solved</div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-6">Performance Metrics</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-300">Response Time</span>
              <span className="text-white font-bold">
                {metrics.responseTime.toFixed(0)}ms
              </span>
            </div>
            <div className="bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-green-500 to-emerald-500 h-full transition-all"
                style={{ width: `${Math.min((metrics.responseTime / 1000) * 100, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-300 flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>System Uptime</span>
              </span>
              <span className="text-white font-bold">
                {formatUptime(metrics.uptime)}
              </span>
            </div>
            <div className="bg-white/10 rounded-full h-2 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-cyan-500 h-full w-full" />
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
          {[
            { name: 'Claude AI', status: true, color: 'blue' },
            { name: 'Genetic Programming', status: true, color: 'green' },
            { name: 'Constraint Solving', status: true, color: 'purple' },
            { name: 'Neuro-Symbolic', status: true, color: 'orange' },
            { name: 'Reactive Streams', status: true, color: 'cyan' },
            { name: 'Self-Adaptation', status: true, color: 'yellow' },
            { name: 'Event Processing', status: true, color: 'pink' },
            { name: 'Knowledge Base', status: true, color: 'indigo' },
          ].map((feature) => (
            <div
              key={feature.name}
              className={`bg-${feature.color}-500/20 border border-${feature.color}-500/50 rounded-lg p-4`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`w-2 h-2 rounded-full bg-${feature.color}-400 ${feature.status ? 'animate-pulse' : ''}`} />
                <div className={`text-${feature.color}-400 text-xs font-semibold`}>
                  {feature.status ? 'ACTIVE' : 'INACTIVE'}
                </div>
              </div>
              <div className="text-white font-semibold text-sm">{feature.name}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Conversations */}
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-4">Recent Activity</h3>
        
        <div className="space-y-3">
          {[
            { type: 'conversation', action: 'New chat session started', time: '2 min ago' },
            { type: 'evolution', action: 'Genetic algorithm completed', time: '5 min ago' },
            { type: 'constraint', action: 'Sudoku problem solved', time: '8 min ago' },
            { type: 'adaptation', action: 'System parameter adjusted', time: '12 min ago' },
          ].map((activity, index) => (
            <div
              key={index}
              className="bg-white/5 rounded-lg p-3 flex items-center justify-between hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 rounded-full bg-cyan-400" />
                <div className="text-white">{activity.action}</div>
              </div>
              <div className="text-gray-400 text-sm">{activity.time}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
