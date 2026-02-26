'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/api'
import { RiTerminalBoxFill, RiShieldKeyholeLine, RiSignalTowerFill, RiSendPlaneFill, RiPulseLine, RiDatabase2Fill, RiRadarLine, RiLockLine, RiAlarmWarningLine, RiEyeLine } from 'react-icons/ri'
import { TbCpu, TbNetwork, TbBrain, TbActivityHeartbeat, TbTerminal2, TbChevronRight, TbAlertTriangle } from 'react-icons/tb'
import { HiSignal, HiMiniCommandLine, HiChevronDown, HiChevronUp } from 'react-icons/hi2'
import { BiChip, BiNetworkChart } from 'react-icons/bi'
import { VscTerminalBash, VscCircleFilled } from 'react-icons/vsc'
import { BsShieldLockFill, BsLightningChargeFill } from 'react-icons/bs'

// ===== TYPES =====
interface SystemMetrics {
  quantum_cores_active: string
  neural_load: string
  netgrid_latency: string
  threat_level: string
}

interface NexusResponse {
  system_status: string
  response: string
  system_metrics: SystemMetrics
  classification: string
}

interface TerminalMessage {
  id: string
  type: 'operator' | 'nexus' | 'system'
  content: string
  timestamp: string
  classification?: string
  systemStatus?: string
  metrics?: SystemMetrics
}

interface ActivityLogEntry {
  id: string
  timestamp: string
  action: string
  classification: string
}

// ===== CONSTANTS =====
const AGENT_ID = '699f94a7a4a118c2158fae3a'

const DEFAULT_METRICS: SystemMetrics = {
  quantum_cores_active: '12/12',
  neural_load: '23%',
  netgrid_latency: '0.3ms',
  threat_level: 'LOW',
}

const BOOT_SEQUENCE = [
  '[2077.02.26] NEXUS-7 SYSTEM INITIALIZING...',
  '[2077.02.26] QUANTUM CORES: ONLINE',
  '[2077.02.26] NEURAL NETWORK: CALIBRATED',
  '[2077.02.26] NETGRID CONNECTION: ESTABLISHED',
  '[2077.02.26] THREAT DETECTION: ACTIVE',
  '[2077.02.26] ENCRYPTION LAYER: AES-512-QUANTUM',
  '[2077.02.26] SYSTEM READY - AWAITING OPERATOR INPUT',
]

const SUBSYSTEMS = [
  { name: 'QUANTUM PROCESSOR', status: 'ONLINE' },
  { name: 'NEURAL MATRIX', status: 'ONLINE' },
  { name: 'THREAT SCANNER', status: 'ACTIVE' },
  { name: 'DATA ENCRYPTOR', status: 'ONLINE' },
  { name: 'MEMORY BANKS', status: 'OPTIMAL' },
  { name: 'FIREWALL v7.2', status: 'ACTIVE' },
]

// ===== CSS KEYFRAMES (inline style tag approach for animations) =====
const CYBER_STYLES = `
@keyframes scanline {
  0% { transform: translateY(-100%); }
  100% { transform: translateY(100vh); }
}
@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 5px rgba(0,240,255,0.3), 0 0 10px rgba(0,240,255,0.1); }
  50% { box-shadow: 0 0 15px rgba(0,240,255,0.5), 0 0 30px rgba(0,240,255,0.2); }
}
@keyframes flicker {
  0%, 100% { opacity: 1; }
  92% { opacity: 1; }
  93% { opacity: 0.8; }
  94% { opacity: 1; }
  96% { opacity: 0.9; }
  97% { opacity: 1; }
}
@keyframes text-glow {
  0%, 100% { text-shadow: 0 0 4px rgba(0,240,255,0.5); }
  50% { text-shadow: 0 0 12px rgba(0,240,255,0.8), 0 0 20px rgba(0,240,255,0.3); }
}
@keyframes data-scroll {
  0% { transform: translateY(0); }
  100% { transform: translateY(-50%); }
}
@keyframes border-pulse {
  0%, 100% { border-color: rgba(0,240,255,0.2); }
  50% { border-color: rgba(0,240,255,0.5); }
}
@keyframes dot-pulse {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}
@keyframes typing-cursor {
  0%, 100% { border-right-color: #00f0ff; }
  50% { border-right-color: transparent; }
}
@keyframes threat-pulse-red {
  0%, 100% { color: #ff3333; text-shadow: 0 0 8px rgba(255,51,51,0.5); }
  50% { color: #ff6666; text-shadow: 0 0 16px rgba(255,51,51,0.8); }
}
@keyframes threat-pulse-yellow {
  0%, 100% { color: #ffaa00; text-shadow: 0 0 8px rgba(255,170,0,0.5); }
  50% { color: #ffcc44; text-shadow: 0 0 16px rgba(255,170,0,0.8); }
}
@keyframes boot-line {
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes metric-bar-fill {
  from { width: 0%; }
  to { width: var(--fill-width); }
}
`

// ===== HELPER FUNCTIONS =====
function generateSessionId(): string {
  const chars = '0123456789abcdef'
  let result = ''
  for (let i = 0; i < 16; i++) {
    result += chars[Math.floor(Math.random() * chars.length)]
  }
  return result
}

function generateHexLine(): string {
  const chars = '0123456789ABCDEF'
  let result = '0x'
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)]
  }
  result += ' '
  for (let i = 0; i < 16; i++) {
    result += chars[Math.floor(Math.random() * chars.length)]
    if (i % 2 === 1) result += ' '
  }
  return result
}

function formatTimestamp(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function parsePercentage(val: string): number {
  const match = val?.match?.(/(\d+(?:\.\d+)?)/)
  return match ? Math.min(parseFloat(match[1]), 100) : 0
}

function parseCoresFraction(val: string): number {
  const match = val?.match?.(/(\d+)\s*\/\s*(\d+)/)
  if (match) return (parseInt(match[1]) / parseInt(match[2])) * 100
  const pctMatch = val?.match?.(/(\d+(?:\.\d+)?)/)
  return pctMatch ? Math.min(parseFloat(pctMatch[1]), 100) : 100
}

function getThreatColor(level: string): string {
  const l = (level ?? '').toUpperCase()
  if (l.includes('HIGH') || l.includes('CRITICAL') || l.includes('SEVERE')) return '#ff3333'
  if (l.includes('MEDIUM') || l.includes('ELEVATED') || l.includes('MODERATE') || l.includes('YELLOW')) return '#ffaa00'
  return '#00ff88'
}

function getThreatAnimation(level: string): string {
  const l = (level ?? '').toUpperCase()
  if (l.includes('HIGH') || l.includes('CRITICAL') || l.includes('SEVERE')) return 'threat-pulse-red 1s ease-in-out infinite'
  if (l.includes('MEDIUM') || l.includes('ELEVATED') || l.includes('MODERATE')) return 'threat-pulse-yellow 1.5s ease-in-out infinite'
  return 'none'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1" style={{ color: '#00f0ff' }}>{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1" style={{ color: '#00f0ff' }}>{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2" style={{ color: '#00f0ff' }}>{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm" style={{ color: '#c8d6e5' }}>{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm" style={{ color: '#c8d6e5' }}>{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm" style={{ color: '#c8d6e5' }}>{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold" style={{ color: '#00f0ff' }}>{part}</strong> : part)
}


// ===== COMPONENTS =====

function ScanlineOverlay() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50"
      style={{
        background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,240,255,0.015) 2px, rgba(0,240,255,0.015) 4px)',
      }}
    />
  )
}

function TopBar({ currentTime, uptime }: { currentTime: string; uptime: string }) {
  return (
    <div
      className="flex items-center justify-between px-4 py-2 border-b"
      style={{
        background: 'linear-gradient(180deg, rgba(0,240,255,0.06) 0%, rgba(10,14,26,0.95) 100%)',
        borderColor: 'rgba(0,240,255,0.2)',
      }}
    >
      <div className="flex items-center gap-3">
        <RiTerminalBoxFill style={{ color: '#00f0ff', fontSize: '20px' }} />
        <span
          className="text-sm font-bold tracking-widest"
          style={{
            color: '#00f0ff',
            fontFamily: "'Courier New', Consolas, monospace",
            animation: 'text-glow 3s ease-in-out infinite',
          }}
        >
          NEXUS-7 SYSTEM CONSOLE v2077.4.1
        </span>
        <span style={{ animation: 'blink 1s ease-in-out infinite' }}>
          <VscCircleFilled style={{ color: '#00ff88', fontSize: '8px' }} />
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <HiSignal style={{ color: '#00ff88', fontSize: '14px' }} />
          <span className="text-xs" style={{ color: '#00ff88', fontFamily: "'Courier New', Consolas, monospace" }}>
            CONNECTED
          </span>
        </div>
        <div className="flex items-center gap-2">
          <TbActivityHeartbeat style={{ color: '#00f0ff', fontSize: '14px' }} />
          <span className="text-xs" style={{ color: 'rgba(0,240,255,0.7)', fontFamily: "'Courier New', Consolas, monospace" }}>
            UPTIME {uptime}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: '#e0e0e0', fontFamily: "'Courier New', Consolas, monospace" }}>
            {currentTime}
          </span>
        </div>
      </div>
    </div>
  )
}

function MetricBar({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-xs font-bold tracking-wider" style={{ color: 'rgba(224,224,224,0.7)', fontFamily: "'Courier New', Consolas, monospace" }}>
            {label}
          </span>
        </div>
        <span className="text-xs font-bold" style={{ color, fontFamily: "'Courier New', Consolas, monospace" }}>
          {Math.round(value)}%
        </span>
      </div>
      <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgba(0,240,255,0.08)', border: '1px solid rgba(0,240,255,0.15)' }}>
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{
            width: `${value}%`,
            background: `linear-gradient(90deg, ${color}66, ${color})`,
            boxShadow: `0 0 8px ${color}66`,
          }}
        />
      </div>
    </div>
  )
}

function LeftSidebar({ metrics }: { metrics: SystemMetrics }) {
  const coresPercent = parseCoresFraction(metrics?.quantum_cores_active ?? '12/12')
  const neuralPercent = parsePercentage(metrics?.neural_load ?? '23%')
  const threatColor = getThreatColor(metrics?.threat_level ?? 'LOW')
  const threatAnim = getThreatAnimation(metrics?.threat_level ?? 'LOW')

  return (
    <div
      className="w-64 border-r flex flex-col overflow-y-auto"
      style={{
        background: 'linear-gradient(180deg, rgba(10,14,26,0.98) 0%, rgba(5,8,18,0.98) 100%)',
        borderColor: 'rgba(0,240,255,0.15)',
        minWidth: '240px',
      }}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b" style={{ borderColor: 'rgba(0,240,255,0.1)' }}>
        <div className="flex items-center gap-2 mb-1">
          <TbCpu style={{ color: '#00f0ff', fontSize: '16px' }} />
          <span className="text-xs font-bold tracking-widest" style={{ color: '#00f0ff', fontFamily: "'Courier New', Consolas, monospace" }}>
            SYSTEM METRICS
          </span>
        </div>
        <div className="h-px w-full mt-2" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,240,255,0.3), transparent)' }} />
      </div>

      {/* Metrics */}
      <div className="px-4 py-4 flex-1">
        <MetricBar
          label="QUANTUM CORES"
          value={coresPercent}
          icon={<BiChip style={{ color: '#00f0ff', fontSize: '14px' }} />}
          color="#00f0ff"
        />
        <div className="text-xs text-right -mt-2 mb-4" style={{ color: 'rgba(0,240,255,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
          {metrics?.quantum_cores_active ?? '12/12'}
        </div>

        <MetricBar
          label="NEURAL LOAD"
          value={neuralPercent}
          icon={<TbBrain style={{ color: '#ff00aa', fontSize: '14px' }} />}
          color="#ff00aa"
        />
        <div className="text-xs text-right -mt-2 mb-4" style={{ color: 'rgba(255,0,170,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
          {metrics?.neural_load ?? '23%'}
        </div>

        {/* NetGrid Latency */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <TbNetwork style={{ color: '#00ff88', fontSize: '14px' }} />
            <span className="text-xs font-bold tracking-wider" style={{ color: 'rgba(224,224,224,0.7)', fontFamily: "'Courier New', Consolas, monospace" }}>
              NETGRID LATENCY
            </span>
          </div>
          <div
            className="text-2xl font-bold text-center py-2 rounded"
            style={{
              color: '#00ff88',
              fontFamily: "'Courier New', Consolas, monospace",
              background: 'rgba(0,255,136,0.05)',
              border: '1px solid rgba(0,255,136,0.15)',
              animation: 'flicker 4s linear infinite',
              textShadow: '0 0 8px rgba(0,255,136,0.5)',
            }}
          >
            {metrics?.netgrid_latency ?? '0.3ms'}
          </div>
        </div>

        {/* Threat Level */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <RiAlarmWarningLine style={{ color: threatColor, fontSize: '14px' }} />
            <span className="text-xs font-bold tracking-wider" style={{ color: 'rgba(224,224,224,0.7)', fontFamily: "'Courier New', Consolas, monospace" }}>
              THREAT LEVEL
            </span>
          </div>
          <div
            className="text-xl font-bold text-center py-2 rounded"
            style={{
              color: threatColor,
              fontFamily: "'Courier New', Consolas, monospace",
              background: `${threatColor}0d`,
              border: `1px solid ${threatColor}33`,
              animation: threatAnim,
            }}
          >
            {(metrics?.threat_level ?? 'LOW').toUpperCase()}
          </div>
        </div>

        {/* Divider */}
        <div className="h-px w-full my-4" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,240,255,0.2), transparent)' }} />

        {/* Mini subsystem indicators */}
        <div className="mb-2">
          <span className="text-xs font-bold tracking-widest" style={{ color: 'rgba(0,240,255,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
            CORE MODULES
          </span>
        </div>
        {SUBSYSTEMS.map((sys, i) => (
          <div key={i} className="flex items-center justify-between py-1">
            <span className="text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
              {sys.name}
            </span>
            <span className="text-xs font-bold" style={{ color: '#00ff88', fontFamily: "'Courier New', Consolas, monospace" }}>
              {sys.status}
            </span>
          </div>
        ))}
      </div>

      {/* Agent Info */}
      <div className="px-4 py-3 border-t" style={{ borderColor: 'rgba(0,240,255,0.1)' }}>
        <div className="flex items-center gap-2 mb-2">
          <RiDatabase2Fill style={{ color: 'rgba(0,240,255,0.5)', fontSize: '12px' }} />
          <span className="text-xs tracking-wider" style={{ color: 'rgba(0,240,255,0.4)', fontFamily: "'Courier New', Consolas, monospace" }}>
            AGENT STATUS
          </span>
        </div>
        <div className="flex items-center gap-2">
          <VscCircleFilled style={{ color: '#00ff88', fontSize: '8px' }} />
          <span className="text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
            NEXUS-7 AI CORE
          </span>
        </div>
        <div className="text-xs mt-1" style={{ color: 'rgba(224,224,224,0.3)', fontFamily: "'Courier New', Consolas, monospace" }}>
          ID: {AGENT_ID.slice(0, 12)}...
        </div>
      </div>
    </div>
  )
}

function TerminalMessageItem({ msg }: { msg: TerminalMessage }) {
  if (msg.type === 'system') {
    return (
      <div className="py-0.5" style={{ animation: 'boot-line 0.3s ease-out forwards' }}>
        <span className="text-xs" style={{ color: '#00ff88', fontFamily: "'Courier New', Consolas, monospace" }}>
          {msg.content}
        </span>
      </div>
    )
  }

  if (msg.type === 'operator') {
    return (
      <div className="py-2">
        <div className="flex items-start gap-2">
          <span className="text-xs font-bold" style={{ color: '#00ff88', fontFamily: "'Courier New', Consolas, monospace" }}>
            [{msg.timestamp}]
          </span>
          <span className="text-xs font-bold" style={{ color: '#00ff88', fontFamily: "'Courier New', Consolas, monospace" }}>
            [OPERATOR]:
          </span>
        </div>
        <div className="ml-4 mt-1">
          <span className="text-sm" style={{ color: '#e0e0e0', fontFamily: "'Courier New', Consolas, monospace" }}>
            {msg.content}
          </span>
        </div>
      </div>
    )
  }

  // nexus response
  return (
    <div className="py-2 rounded px-3 my-1" style={{ background: 'rgba(0,240,255,0.03)', borderLeft: '2px solid rgba(0,240,255,0.3)' }}>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-bold" style={{ color: 'rgba(0,240,255,0.6)', fontFamily: "'Courier New', Consolas, monospace" }}>
          [{msg.timestamp}]
        </span>
        <span className="text-xs font-bold" style={{ color: '#00f0ff', fontFamily: "'Courier New', Consolas, monospace" }}>
          [NEXUS-7]:
        </span>
        {msg.classification && (
          <span
            className="text-xs px-2 py-0.5 rounded font-bold"
            style={{
              color: '#ff00aa',
              background: 'rgba(255,0,170,0.1)',
              border: '1px solid rgba(255,0,170,0.3)',
              fontFamily: "'Courier New', Consolas, monospace",
            }}
          >
            {msg.classification}
          </span>
        )}
      </div>
      {msg.systemStatus && (
        <div className="mt-1">
          <span className="text-xs" style={{ color: 'rgba(0,240,255,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
            STATUS: {msg.systemStatus}
          </span>
        </div>
      )}
      <div className="mt-2 ml-2">
        {renderMarkdown(msg.content)}
      </div>
    </div>
  )
}

function ProcessingIndicator() {
  return (
    <div className="py-2 flex items-center gap-2">
      <span className="text-xs font-bold" style={{ color: '#ff00aa', fontFamily: "'Courier New', Consolas, monospace" }}>
        [PROCESSING QUERY
      </span>
      <span style={{ animation: 'dot-pulse 0.6s ease-in-out infinite' }}>
        <VscCircleFilled style={{ color: '#ff00aa', fontSize: '6px' }} />
      </span>
      <span style={{ animation: 'dot-pulse 0.6s ease-in-out 0.2s infinite' }}>
        <VscCircleFilled style={{ color: '#ff00aa', fontSize: '6px' }} />
      </span>
      <span style={{ animation: 'dot-pulse 0.6s ease-in-out 0.4s infinite' }}>
        <VscCircleFilled style={{ color: '#ff00aa', fontSize: '6px' }} />
      </span>
      <span className="text-xs font-bold" style={{ color: '#ff00aa', fontFamily: "'Courier New', Consolas, monospace" }}>
        ]
      </span>
    </div>
  )
}

function RightSidebar({ activityLog, hexLines }: { activityLog: ActivityLogEntry[]; hexLines: string[] }) {
  return (
    <div
      className="w-64 border-l flex flex-col overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, rgba(10,14,26,0.98) 0%, rgba(5,8,18,0.98) 100%)',
        borderColor: 'rgba(0,240,255,0.15)',
        minWidth: '240px',
      }}
    >
      {/* Activity log */}
      <div className="px-4 py-3 border-b flex-shrink-0" style={{ borderColor: 'rgba(0,240,255,0.1)' }}>
        <div className="flex items-center gap-2">
          <RiPulseLine style={{ color: '#ff00aa', fontSize: '16px' }} />
          <span className="text-xs font-bold tracking-widest" style={{ color: '#ff00aa', fontFamily: "'Courier New', Consolas, monospace" }}>
            ACTIVITY LOG
          </span>
        </div>
      </div>

      <div className="px-4 py-2 overflow-y-auto flex-1" style={{ maxHeight: '40%' }}>
        {Array.isArray(activityLog) && activityLog.length > 0 ? (
          activityLog.map((entry) => (
            <div key={entry.id} className="py-1.5 border-b" style={{ borderColor: 'rgba(0,240,255,0.05)' }}>
              <div className="text-xs" style={{ color: 'rgba(0,240,255,0.4)', fontFamily: "'Courier New', Consolas, monospace" }}>
                {entry.timestamp}
              </div>
              <div className="text-xs truncate" style={{ color: 'rgba(224,224,224,0.6)', fontFamily: "'Courier New', Consolas, monospace" }}>
                {entry.action}
              </div>
              <span
                className="text-xs px-1 rounded"
                style={{
                  color: '#ff00aa',
                  background: 'rgba(255,0,170,0.08)',
                  fontFamily: "'Courier New', Consolas, monospace",
                  fontSize: '10px',
                }}
              >
                {entry.classification}
              </span>
            </div>
          ))
        ) : (
          <div className="text-xs py-2" style={{ color: 'rgba(224,224,224,0.3)', fontFamily: "'Courier New', Consolas, monospace" }}>
            NO ACTIVITY LOGGED
          </div>
        )}
      </div>

      {/* Connection Status */}
      <div className="px-4 py-3 border-t border-b flex-shrink-0" style={{ borderColor: 'rgba(0,240,255,0.1)' }}>
        <div className="flex items-center gap-2 mb-2">
          <BiNetworkChart style={{ color: '#00f0ff', fontSize: '14px' }} />
          <span className="text-xs font-bold tracking-wider" style={{ color: 'rgba(0,240,255,0.6)', fontFamily: "'Courier New', Consolas, monospace" }}>
            CONNECTION
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <VscCircleFilled style={{ color: '#00ff88', fontSize: '6px' }} />
            <span className="text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>UPLINK: ACTIVE</span>
          </div>
          <div className="flex items-center gap-2">
            <VscCircleFilled style={{ color: '#00ff88', fontSize: '6px' }} />
            <span className="text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>ENCRYPTION: ON</span>
          </div>
          <div className="flex items-center gap-2">
            <VscCircleFilled style={{ color: '#00ff88', fontSize: '6px' }} />
            <span className="text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>PROTOCOL: QE-7</span>
          </div>
        </div>
      </div>

      {/* Hex data stream */}
      <div className="px-4 py-3 flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <RiRadarLine style={{ color: 'rgba(0,240,255,0.4)', fontSize: '14px' }} />
          <span className="text-xs font-bold tracking-wider" style={{ color: 'rgba(0,240,255,0.4)', fontFamily: "'Courier New', Consolas, monospace" }}>
            DATA STREAM
          </span>
        </div>
      </div>
      <div className="px-4 overflow-hidden flex-1 relative">
        <div
          style={{
            animation: 'data-scroll 20s linear infinite',
            fontFamily: "'Courier New', Consolas, monospace",
          }}
        >
          {Array.isArray(hexLines) && hexLines.map((line, i) => (
            <div key={i} className="text-xs py-0.5 whitespace-nowrap" style={{ color: 'rgba(0,240,255,0.15)' }}>
              {line}
            </div>
          ))}
          {Array.isArray(hexLines) && hexLines.map((line, i) => (
            <div key={`dup-${i}`} className="text-xs py-0.5 whitespace-nowrap" style={{ color: 'rgba(0,240,255,0.15)' }}>
              {line}
            </div>
          ))}
        </div>
        <div
          className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
          style={{ background: 'linear-gradient(transparent, rgba(5,8,18,1))' }}
        />
      </div>
    </div>
  )
}

function BottomBar({ sessionId }: { sessionId: string }) {
  return (
    <div
      className="flex items-center justify-between px-4 py-2 border-t"
      style={{
        background: 'linear-gradient(0deg, rgba(0,240,255,0.04) 0%, rgba(10,14,26,0.95) 100%)',
        borderColor: 'rgba(0,240,255,0.15)',
      }}
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <BsShieldLockFill style={{ color: '#00ff88', fontSize: '12px' }} />
          <span className="text-xs font-bold" style={{ color: '#00ff88', fontFamily: "'Courier New', Consolas, monospace" }}>
            SECURE CONNECTION ESTABLISHED
          </span>
        </div>
        <div className="flex items-center gap-2">
          <RiLockLine style={{ color: 'rgba(0,240,255,0.5)', fontSize: '12px' }} />
          <span className="text-xs" style={{ color: 'rgba(0,240,255,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
            ENCRYPTED CHANNEL
          </span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <RiSignalTowerFill style={{ color: 'rgba(0,240,255,0.4)', fontSize: '12px' }} />
          <span className="text-xs" style={{ color: 'rgba(224,224,224,0.4)', fontFamily: "'Courier New', Consolas, monospace" }}>
            NETGRID: STABLE
          </span>
        </div>
        <span className="text-xs" style={{ color: 'rgba(224,224,224,0.3)', fontFamily: "'Courier New', Consolas, monospace" }}>
          SESSION: {sessionId}
        </span>
      </div>
    </div>
  )
}

function MobileSidebarToggle({ label, icon, isOpen, onToggle, children }: {
  label: string; icon: React.ReactNode; isOpen: boolean; onToggle: () => void; children: React.ReactNode
}) {
  return (
    <div className="border-b" style={{ borderColor: 'rgba(0,240,255,0.1)' }}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3"
        style={{ background: 'rgba(0,240,255,0.03)' }}
      >
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-xs font-bold tracking-widest" style={{ color: '#00f0ff', fontFamily: "'Courier New', Consolas, monospace" }}>
            {label}
          </span>
        </div>
        {isOpen ? <HiChevronUp style={{ color: '#00f0ff', fontSize: '16px' }} /> : <HiChevronDown style={{ color: '#00f0ff', fontSize: '16px' }} />}
      </button>
      {isOpen && <div className="px-4 py-3">{children}</div>}
    </div>
  )
}


// ===== ERROR BOUNDARY =====
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0e1a', color: '#e0e0e0' }}>
          <div className="text-center p-8 max-w-md">
            <RiAlarmWarningLine style={{ color: '#ff3333', fontSize: '48px', margin: '0 auto 16px' }} />
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#ff3333', fontFamily: "'Courier New', Consolas, monospace" }}>SYSTEM ERROR DETECTED</h2>
            <p className="mb-4 text-sm" style={{ color: 'rgba(224,224,224,0.6)', fontFamily: "'Courier New', Consolas, monospace" }}>{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 rounded text-sm font-bold"
              style={{
                background: 'rgba(0,240,255,0.1)',
                border: '1px solid rgba(0,240,255,0.3)',
                color: '#00f0ff',
                fontFamily: "'Courier New', Consolas, monospace",
              }}
            >
              REINITIALIZE SYSTEM
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}


// ===== MAIN PAGE =====
export default function Page() {
  // State
  const [messages, setMessages] = useState<TerminalMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [metrics, setMetrics] = useState<SystemMetrics>(DEFAULT_METRICS)
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([])
  const [bootComplete, setBootComplete] = useState(false)
  const [bootIndex, setBootIndex] = useState(0)
  const [currentTime, setCurrentTime] = useState('')
  const [uptime, setUptime] = useState(0)
  const [sessionId, setSessionId] = useState('')
  const [hexLines, setHexLines] = useState<string[]>([])
  const [sampleMode, setSampleMode] = useState(false)
  const [mobileMetrics, setMobileMetrics] = useState(false)
  const [mobileActivity, setMobileActivity] = useState(false)

  const terminalRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Initialize
  useEffect(() => {
    setSessionId(generateSessionId())
    setCurrentTime(new Date().toLocaleString('en-US', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }))

    const lines: string[] = []
    for (let i = 0; i < 40; i++) {
      lines.push(generateHexLine())
    }
    setHexLines(lines)
  }, [])

  // Boot sequence
  useEffect(() => {
    if (bootIndex < BOOT_SEQUENCE.length) {
      const timer = setTimeout(() => {
        setMessages(prev => [...prev, {
          id: `boot-${bootIndex}`,
          type: 'system',
          content: BOOT_SEQUENCE[bootIndex],
          timestamp: formatTimestamp(new Date()),
        }])
        setBootIndex(prev => prev + 1)
      }, 300 + bootIndex * 150)
      return () => clearTimeout(timer)
    } else if (bootIndex === BOOT_SEQUENCE.length) {
      setBootComplete(true)
    }
  }, [bootIndex])

  // Clock / uptime
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleString('en-US', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }))
      setUptime(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight
    }
  }, [messages, isLoading])

  // Sample data
  useEffect(() => {
    if (sampleMode) {
      const sampleMessages: TerminalMessage[] = [
        ...BOOT_SEQUENCE.map((line, i) => ({
          id: `sample-boot-${i}`,
          type: 'system' as const,
          content: line,
          timestamp: '00:00:01',
        })),
        {
          id: 'sample-op-1',
          type: 'operator' as const,
          content: 'Run full system diagnostic on quantum processing array',
          timestamp: '14:23:07',
        },
        {
          id: 'sample-nx-1',
          type: 'nexus' as const,
          content: '## Quantum Processing Array Diagnostic Report\n\nFull diagnostic scan of all 12 quantum processing cores completed.\n\n### Core Status\n- **Core 01-04**: Operating at peak efficiency (99.7% coherence)\n- **Core 05-08**: Nominal performance (98.2% coherence)\n- **Core 09-12**: Recently calibrated (99.9% coherence)\n\n### Performance Metrics\n- Total processing throughput: **847 TQOPS** (Tera Quantum Operations Per Second)\n- Error correction rate: **0.0003%**\n- Quantum decoherence margin: **Well within acceptable parameters**\n\n### Recommendations\n1. Schedule preventive maintenance on cores 05-08 within next 72 hours\n2. Update quantum error correction firmware to v7.2.1\n3. Monitor thermal output on core cluster B',
          timestamp: '14:23:12',
          classification: 'DIAGNOSTIC',
          systemStatus: '[NEXUS-7 ONLINE] All systems nominal',
          metrics: {
            quantum_cores_active: '12/12',
            neural_load: '47%',
            netgrid_latency: '0.2ms',
            threat_level: 'LOW',
          },
        },
        {
          id: 'sample-op-2',
          type: 'operator' as const,
          content: 'Analyze incoming network traffic for anomalies',
          timestamp: '14:25:33',
        },
        {
          id: 'sample-nx-2',
          type: 'nexus' as const,
          content: '## Network Traffic Analysis\n\nScanning all active NetGrid connections...\n\n### Summary\n- **Total active connections**: 2,847\n- **Flagged connections**: 3\n- **Blocked attempts**: 17 (last 24h)\n\n### Anomalies Detected\n- Unusual packet pattern from node **0xAF3C** - potential reconnaissance scan\n- Elevated data transfer rate on port **7744** - investigating\n- Encrypted payload mismatch on tunnel **QE-SIGMA-9**\n\n### Action Taken\n- All flagged connections quarantined for deep inspection\n- Firewall rules updated with new threat signatures\n- Alert level maintained at **ELEVATED** pending analysis',
          timestamp: '14:25:41',
          classification: 'ANALYSIS',
          systemStatus: '[NEXUS-7 ONLINE] Threat scanner active',
          metrics: {
            quantum_cores_active: '12/12',
            neural_load: '63%',
            netgrid_latency: '0.5ms',
            threat_level: 'ELEVATED',
          },
        },
      ]
      setMessages(sampleMessages)
      setMetrics({
        quantum_cores_active: '12/12',
        neural_load: '63%',
        netgrid_latency: '0.5ms',
        threat_level: 'ELEVATED',
      })
      setActivityLog([
        { id: 'al-1', timestamp: '14:23:07', action: 'System diagnostic requested', classification: 'DIAGNOSTIC' },
        { id: 'al-2', timestamp: '14:25:33', action: 'Network traffic analysis', classification: 'ANALYSIS' },
      ])
    } else {
      // Reset to boot sequence
      const bootMsgs = BOOT_SEQUENCE.slice(0, bootIndex).map((line, i) => ({
        id: `boot-${i}`,
        type: 'system' as const,
        content: line,
        timestamp: formatTimestamp(new Date()),
      }))
      setMessages(bootMsgs)
      setMetrics(DEFAULT_METRICS)
      setActivityLog([])
    }
  }, [sampleMode, bootIndex])

  // Submit handler
  const handleSubmit = useCallback(async () => {
    if (!inputValue.trim() || isLoading) return

    const userMessage = inputValue.trim()
    setInputValue('')

    const ts = formatTimestamp(new Date())

    // Add operator message
    setMessages(prev => [...prev, {
      id: `op-${Date.now()}`,
      type: 'operator',
      content: userMessage,
      timestamp: ts,
    }])

    setIsLoading(true)

    try {
      const result = await callAIAgent(userMessage, AGENT_ID)

      if (result?.success) {
        const agentData = result?.response?.result as NexusResponse | undefined
        const responseText = agentData?.response ?? result?.response?.message ?? 'No response received.'
        const classification = agentData?.classification ?? 'GENERAL'
        const systemStatus = agentData?.system_status ?? ''
        const newMetrics = agentData?.system_metrics

        if (newMetrics) {
          setMetrics({
            quantum_cores_active: newMetrics.quantum_cores_active ?? metrics.quantum_cores_active,
            neural_load: newMetrics.neural_load ?? metrics.neural_load,
            netgrid_latency: newMetrics.netgrid_latency ?? metrics.netgrid_latency,
            threat_level: newMetrics.threat_level ?? metrics.threat_level,
          })
        }

        const responseTs = formatTimestamp(new Date())

        setMessages(prev => [...prev, {
          id: `nx-${Date.now()}`,
          type: 'nexus',
          content: responseText,
          timestamp: responseTs,
          classification,
          systemStatus,
          metrics: newMetrics,
        }])

        setActivityLog(prev => [{
          id: `al-${Date.now()}`,
          timestamp: responseTs,
          action: userMessage.length > 40 ? userMessage.slice(0, 40) + '...' : userMessage,
          classification,
        }, ...prev].slice(0, 20))
      } else {
        const errorMsg = result?.error ?? 'Connection to NEXUS-7 failed.'
        setMessages(prev => [...prev, {
          id: `err-${Date.now()}`,
          type: 'nexus',
          content: `[ERROR] ${errorMsg}`,
          timestamp: formatTimestamp(new Date()),
          classification: 'ERROR',
        }])
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        type: 'nexus',
        content: '[CRITICAL ERROR] Communication link severed. Retrying...',
        timestamp: formatTimestamp(new Date()),
        classification: 'ERROR',
      }])
    } finally {
      setIsLoading(false)
    }
  }, [inputValue, isLoading, metrics])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }, [handleSubmit])

  return (
    <ErrorBoundary>
      <style dangerouslySetInnerHTML={{ __html: CYBER_STYLES }} />
      <ScanlineOverlay />
      <div
        className="min-h-screen flex flex-col"
        style={{
          background: 'radial-gradient(ellipse at 20% 50%, rgba(0,240,255,0.03) 0%, transparent 50%), radial-gradient(ellipse at 80% 50%, rgba(255,0,170,0.02) 0%, transparent 50%), #0a0e1a',
          fontFamily: "'Courier New', Consolas, monospace",
          color: '#e0e0e0',
        }}
      >
        {/* Grid background */}
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            backgroundImage: 'linear-gradient(rgba(0,240,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.03) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Top bar */}
        <div className="relative z-10">
          <TopBar currentTime={currentTime} uptime={formatUptime(uptime)} />
        </div>

        {/* Sample Data Toggle */}
        <div className="absolute top-2 right-4 z-20 flex items-center gap-2 md:right-6">
          <span className="text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
            SAMPLE DATA
          </span>
          <button
            onClick={() => setSampleMode(!sampleMode)}
            className="relative w-10 h-5 rounded-full transition-all duration-300"
            style={{
              background: sampleMode ? 'rgba(0,240,255,0.3)' : 'rgba(224,224,224,0.15)',
              border: `1px solid ${sampleMode ? 'rgba(0,240,255,0.5)' : 'rgba(224,224,224,0.2)'}`,
            }}
          >
            <div
              className="absolute top-0.5 w-3.5 h-3.5 rounded-full transition-all duration-300"
              style={{
                left: sampleMode ? '22px' : '3px',
                background: sampleMode ? '#00f0ff' : 'rgba(224,224,224,0.5)',
                boxShadow: sampleMode ? '0 0 8px rgba(0,240,255,0.5)' : 'none',
              }}
            />
          </button>
        </div>

        {/* Main content area */}
        <div className="flex flex-1 relative z-10 overflow-hidden">
          {/* Left sidebar - desktop */}
          <div className="hidden lg:flex">
            <LeftSidebar metrics={metrics} />
          </div>

          {/* Center terminal */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Mobile sidebar toggles */}
            <div className="lg:hidden">
              <MobileSidebarToggle
                label="SYSTEM METRICS"
                icon={<TbCpu style={{ color: '#00f0ff', fontSize: '16px' }} />}
                isOpen={mobileMetrics}
                onToggle={() => setMobileMetrics(!mobileMetrics)}
              >
                <div>
                  <MetricBar label="QUANTUM CORES" value={parseCoresFraction(metrics?.quantum_cores_active ?? '12/12')} icon={<BiChip style={{ color: '#00f0ff', fontSize: '14px' }} />} color="#00f0ff" />
                  <MetricBar label="NEURAL LOAD" value={parsePercentage(metrics?.neural_load ?? '23%')} icon={<TbBrain style={{ color: '#ff00aa', fontSize: '14px' }} />} color="#ff00aa" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs" style={{ color: 'rgba(224,224,224,0.6)' }}>LATENCY: {metrics?.netgrid_latency ?? '0.3ms'}</span>
                    <span className="text-xs font-bold" style={{ color: getThreatColor(metrics?.threat_level ?? 'LOW') }}>THREAT: {(metrics?.threat_level ?? 'LOW').toUpperCase()}</span>
                  </div>
                </div>
              </MobileSidebarToggle>
              <MobileSidebarToggle
                label="ACTIVITY LOG"
                icon={<RiPulseLine style={{ color: '#ff00aa', fontSize: '16px' }} />}
                isOpen={mobileActivity}
                onToggle={() => setMobileActivity(!mobileActivity)}
              >
                <div>
                  {Array.isArray(activityLog) && activityLog.length > 0 ? activityLog.slice(0, 5).map(entry => (
                    <div key={entry.id} className="py-1 text-xs" style={{ color: 'rgba(224,224,224,0.5)', fontFamily: "'Courier New', Consolas, monospace" }}>
                      [{entry.timestamp}] {entry.action}
                    </div>
                  )) : (
                    <div className="text-xs" style={{ color: 'rgba(224,224,224,0.3)' }}>NO ACTIVITY LOGGED</div>
                  )}
                </div>
              </MobileSidebarToggle>
            </div>

            {/* Terminal header */}
            <div className="flex items-center gap-2 px-4 py-2 border-b" style={{ borderColor: 'rgba(0,240,255,0.1)', background: 'rgba(0,240,255,0.02)' }}>
              <VscTerminalBash style={{ color: '#00f0ff', fontSize: '14px' }} />
              <span className="text-xs font-bold tracking-wider" style={{ color: '#00f0ff' }}>
                NEXUS-7 TERMINAL
              </span>
              <span className="text-xs" style={{ color: 'rgba(0,240,255,0.3)' }}>//</span>
              <span className="text-xs" style={{ color: 'rgba(224,224,224,0.4)' }}>
                QUANTUM ENCRYPTED CHANNEL
              </span>
              <div className="flex-1" />
              <div className="flex items-center gap-1">
                <VscCircleFilled style={{ color: '#ff3333', fontSize: '8px' }} />
                <VscCircleFilled style={{ color: '#ffaa00', fontSize: '8px' }} />
                <VscCircleFilled style={{ color: '#00ff88', fontSize: '8px' }} />
              </div>
            </div>

            {/* Terminal output */}
            <div
              ref={terminalRef}
              className="flex-1 overflow-y-auto px-4 py-3"
              style={{
                background: 'rgba(5,8,18,0.6)',
                minHeight: '200px',
              }}
              onClick={() => inputRef.current?.focus()}
            >
              {messages.map(msg => (
                <TerminalMessageItem key={msg.id} msg={msg} />
              ))}
              {isLoading && <ProcessingIndicator />}

              {bootComplete && messages.length <= BOOT_SEQUENCE.length && !sampleMode && (
                <div className="mt-4 py-3 px-4 rounded" style={{ background: 'rgba(0,240,255,0.03)', border: '1px dashed rgba(0,240,255,0.15)' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <TbTerminal2 style={{ color: '#00f0ff', fontSize: '16px' }} />
                    <span className="text-sm font-bold" style={{ color: '#00f0ff' }}>SYSTEM READY</span>
                  </div>
                  <p className="text-xs" style={{ color: 'rgba(224,224,224,0.5)' }}>
                    Enter your query below to interact with the NEXUS-7 AI system. Available modes: ANALYSIS, DIAGNOSTIC, GENERAL.
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'rgba(224,224,224,0.35)' }}>
                    Examples: &quot;Run system diagnostic&quot;, &quot;Analyze network traffic&quot;, &quot;Generate performance report&quot;
                  </p>
                </div>
              )}
            </div>

            {/* Input area */}
            <div
              className="px-4 py-3 border-t"
              style={{
                borderColor: 'rgba(0,240,255,0.15)',
                background: 'rgba(10,14,26,0.95)',
              }}
            >
              <div
                className="flex items-center gap-2 rounded-lg px-3 py-2 transition-all duration-300"
                style={{
                  background: 'rgba(0,240,255,0.03)',
                  border: '1px solid rgba(0,240,255,0.2)',
                  boxShadow: '0 0 10px rgba(0,240,255,0.05), inset 0 0 10px rgba(0,240,255,0.02)',
                  animation: 'border-pulse 3s ease-in-out infinite',
                }}
              >
                <TbChevronRight style={{ color: '#00f0ff', fontSize: '16px', flexShrink: 0 }} />
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={bootComplete ? 'ENTER QUERY...' : 'SYSTEM INITIALIZING...'}
                  disabled={!bootComplete || isLoading}
                  className="flex-1 bg-transparent outline-none text-sm placeholder-opacity-30"
                  style={{
                    color: '#e0e0e0',
                    fontFamily: "'Courier New', Consolas, monospace",
                    caretColor: '#00f0ff',
                  }}
                />
                <button
                  onClick={handleSubmit}
                  disabled={!inputValue.trim() || isLoading || !bootComplete}
                  className="flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold tracking-wider transition-all duration-300 disabled:opacity-30"
                  style={{
                    background: inputValue.trim() && !isLoading ? 'rgba(0,240,255,0.15)' : 'rgba(0,240,255,0.05)',
                    border: '1px solid rgba(0,240,255,0.3)',
                    color: '#00f0ff',
                    boxShadow: inputValue.trim() && !isLoading ? '0 0 12px rgba(0,240,255,0.2)' : 'none',
                  }}
                >
                  {isLoading ? (
                    <>
                      <BsLightningChargeFill style={{ fontSize: '12px', animation: 'blink 0.5s ease-in-out infinite' }} />
                      PROCESSING
                    </>
                  ) : (
                    <>
                      <RiSendPlaneFill style={{ fontSize: '12px' }} />
                      TRANSMIT
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right sidebar - desktop */}
          <div className="hidden lg:flex">
            <RightSidebar activityLog={activityLog} hexLines={hexLines} />
          </div>
        </div>

        {/* Bottom bar */}
        <div className="relative z-10">
          <BottomBar sessionId={sessionId} />
        </div>
      </div>
    </ErrorBoundary>
  )
}
