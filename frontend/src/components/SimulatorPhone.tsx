import { useRef, useState } from 'react'
import {
  Camera,
  Hand,
  Loader2,
  Move,
  RotateCcw,
  Terminal,
} from 'lucide-react'
import type { ActionName, DeviceInfo, SimulatorScreenState } from '../types/api'

const LOGICAL_WIDTH = 390
const LOGICAL_HEIGHT = 844

interface RippleItem {
  id: number
  xPct: number
  yPct: number
  x: number
  y: number
}

interface SwipeLine {
  id: number
  x1Pct: number
  y1Pct: number
  x2Pct: number
  y2Pct: number
}

interface SimulatorPhoneProps {
  device: DeviceInfo | null
  screenState: SimulatorScreenState
  interactionMode: 'tap' | 'swipe'
  executionTarget: 'direct' | 'task'
  busy: boolean
  onChangeInteractionMode: (mode: 'tap' | 'swipe') => void
  onChangeExecutionTarget: (target: 'direct' | 'task') => void
  onTriggerAction: (
    action: ActionName,
    parameters: Record<string, unknown>,
  ) => Promise<void>
  onCoordinatesPreview: (coords: {
    x?: number
    y?: number
    start_x?: number
    start_y?: number
    end_x?: number
    end_y?: number
  }) => void
}

const HOME_APPS = [
  { name: 'Settings', bundle: 'com.apple.Preferences', bg: 'linear-gradient(135deg, #475569, #334155)', icon: '⚙️' },
  { name: 'Safari', bundle: 'com.apple.mobilesafari', bg: 'linear-gradient(135deg, #0ea5e9, #2563eb)', icon: '🧭' },
  { name: 'Camera', bundle: 'com.apple.camera', bg: 'linear-gradient(135deg, #334155, #1e293b)', icon: '📷' },
  { name: 'Messages', bundle: 'com.apple.MobileSMS', bg: 'linear-gradient(135deg, #22c55e, #15803d)', icon: '💬' },
  { name: 'Notes', bundle: 'com.apple.mobilenotes', bg: 'linear-gradient(135deg, #facc15, #eab308)', icon: '📝' },
  { name: 'AIS Demo', bundle: 'com.ais.map.demo', bg: 'linear-gradient(135deg, #06b6d4, #6366f1)', icon: '⚡' },
]

export function SimulatorPhone({
  device,
  screenState,
  interactionMode,
  executionTarget,
  busy,
  onChangeInteractionMode,
  onChangeExecutionTarget,
  onTriggerAction,
  onCoordinatesPreview,
}: SimulatorPhoneProps) {
  const screenRef = useRef<HTMLDivElement | null>(null)
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null)
  const [dragStart, setDragStart] = useState<{ x: number; y: number; xPct: number; yPct: number } | null>(null)
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number; xPct: number; yPct: number } | null>(null)
  const [ripples, setRipples] = useState<RippleItem[]>([])
  const [swipeLines, setSwipeLines] = useState<SwipeLine[]>([])
  const [shutterKey, setShutterKey] = useState(0)

  const toLogicalCoords = (clientX: number, clientY: number) => {
    const el = screenRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    const xPct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    const yPct = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    return {
      x: Math.round(xPct * LOGICAL_WIDTH),
      y: Math.round(yPct * LOGICAL_HEIGHT),
      xPct: xPct * 100,
      yPct: yPct * 100,
    }
  }

  const spawnRipple = (x: number, y: number, xPct: number, yPct: number) => {
    const id = Date.now() + Math.random()
    setRipples((prev) => [...prev.slice(-4), { id, x, y, xPct, yPct }])
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id))
    }, 900)
  }

  const spawnSwipeLine = (x1Pct: number, y1Pct: number, x2Pct: number, y2Pct: number) => {
    const id = Date.now() + Math.random()
    setSwipeLines((prev) => [...prev.slice(-3), { id, x1Pct, y1Pct, x2Pct, y2Pct }])
    setTimeout(() => {
      setSwipeLines((prev) => prev.filter((s) => s.id !== id))
    }, 1100)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!device || busy) return
    const pt = toLogicalCoords(e.clientX, e.clientY)
    if (!pt) return
    if (interactionMode === 'swipe') {
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragStart(pt)
      setDragCurrent(pt)
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = toLogicalCoords(e.clientX, e.clientY)
    if (!pt) return
    setHoverCoords({ x: pt.x, y: pt.y })
    if (interactionMode === 'swipe' && dragStart) {
      setDragCurrent(pt)
    }
  }

  const handlePointerUp = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (!device) return
    const pt = toLogicalCoords(e.clientX, e.clientY)
    if (!pt) return

    if (interactionMode === 'tap') {
      spawnRipple(pt.x, pt.y, pt.xPct, pt.yPct)
      onCoordinatesPreview({ x: pt.x, y: pt.y })
      await onTriggerAction('tap', { x: pt.x, y: pt.y })
      return
    }

    if (interactionMode === 'swipe' && dragStart) {
      const start = dragStart
      setDragStart(null)
      setDragCurrent(null)

      const dx = Math.abs(pt.x - start.x)
      const dy = Math.abs(pt.y - start.y)
      if (dx < 8 && dy < 8) {
        spawnRipple(pt.x, pt.y, pt.xPct, pt.yPct)
        onCoordinatesPreview({ x: pt.x, y: pt.y })
        await onTriggerAction('tap', { x: pt.x, y: pt.y })
        return
      }

      spawnSwipeLine(start.xPct, start.yPct, pt.xPct, pt.yPct)
      const swipeParams = {
        start_x: start.x,
        start_y: start.y,
        end_x: pt.x,
        end_y: pt.y,
      }
      onCoordinatesPreview(swipeParams)
      await onTriggerAction('swipe', swipeParams)
    }
  }

  const handleQuickScreenshot = async () => {
    if (!device) return
    setShutterKey((k) => k + 1)
    await onTriggerAction('get_screenshot', {})
  }

  const handleReturnHome = async () => {
    if (!device || !screenState.activeApp) return
    await onTriggerAction('terminate_app', { bundle_id: screenState.activeApp })
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Terminal size={15} color="#38bdf8" />
          <span>Màn hình giả lập tương tác</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {device ? (
            <span className="badge badge-cyan mono">{device.device_id}</span>
          ) : (
            <span className="badge">Chưa chọn thiết bị</span>
          )}
        </div>
      </div>

      <div className="panel-body">
        <div className="sim-toolbar">
          <div className="segmented" title="Chế độ tương tác trên màn hình">
            <button
              type="button"
              className={interactionMode === 'tap' ? 'active' : ''}
              onClick={() => onChangeInteractionMode('tap')}
            >
              <Hand size={13} />
              Tap
            </button>
            <button
              type="button"
              className={interactionMode === 'swipe' ? 'active' : ''}
              onClick={() => onChangeInteractionMode('swipe')}
            >
              <Move size={13} />
              Swipe
            </button>
          </div>

          <div className="segmented" title="Cách gửi lệnh tới Backend">
            <button
              type="button"
              className={executionTarget === 'direct' ? 'active' : ''}
              onClick={() => onChangeExecutionTarget('direct')}
            >
              Direct Action
            </button>
            <button
              type="button"
              className={executionTarget === 'task' ? 'active' : ''}
              onClick={() => onChangeExecutionTarget('task')}
            >
              Task Queue
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
            fontSize: 11.5,
            color: 'var(--text-secondary)',
          }}
        >
          <span className="mono">
            {hoverCoords
              ? `x: ${hoverCoords.x}, y: ${hoverCoords.y} / ${LOGICAL_WIDTH}×${LOGICAL_HEIGHT}`
              : interactionMode === 'tap'
                ? 'Click lên màn hình để gửi Tap'
                : 'Kéo trên màn hình để gửi Swipe'}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleQuickScreenshot}
              disabled={!device || busy}
              title="Chụp màn hình (get_screenshot)"
            >
              <Camera size={12} />
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleReturnHome}
              disabled={!device || busy || !screenState.activeApp}
              title="Đóng app đang chạy (terminate_app)"
            >
              <RotateCcw size={12} />
              Home
            </button>
          </div>
        </div>

        <div className="iphone-bezel">
          <div
            ref={screenRef}
            className="iphone-screen"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setHoverCoords(null)
              setDragStart(null)
              setDragCurrent(null)
            }}
          >
            {shutterKey > 0 ? <div key={shutterKey} className="shutter-flash" /> : null}

            {/* Status bar */}
            <div className="iphone-statusbar">
              <span>09:41</span>
              <div className="dynamic-island">
                <div className="dynamic-island-cam" />
              </div>
              <span>5G 100%</span>
            </div>

            {/* Simulated OS content */}
            <div className="iphone-content">
              {screenState.activeApp ? (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    background: 'rgba(15, 23, 42, 0.86)',
                    border: '1px solid rgba(56, 189, 248, 0.25)',
                    borderRadius: 18,
                    padding: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                      paddingBottom: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 10, color: '#38bdf8', fontWeight: 700 }}>
                        RUNNING APP
                      </div>
                      <div className="mono" style={{ fontSize: 11.5, fontWeight: 600 }}>
                        {screenState.activeApp}
                      </div>
                    </div>
                    <span className="badge badge-emerald" style={{ fontSize: 10 }}>
                      Foreground
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'rgba(2, 6, 23, 0.7)',
                      border: '1px solid rgba(148, 163, 184, 0.2)',
                      borderRadius: 10,
                      padding: 9,
                    }}
                  >
                    <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginBottom: 4 }}>
                      Simulated Input Buffer (input_text)
                    </div>
                    {screenState.inputHistory.length === 0 ? (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Chưa có text nào được nhập...
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {screenState.inputHistory.slice(-4).map((txt, idx) => (
                          <div
                            key={`${idx}-${txt}`}
                            className="mono"
                            style={{
                              fontSize: 11,
                              color: '#e2e8f0',
                              background: 'rgba(56, 189, 248, 0.08)',
                              padding: '4px 7px',
                              borderRadius: 6,
                            }}
                          >
                            &gt; {txt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: 'auto',
                      fontSize: 10.5,
                      color: 'var(--text-secondary)',
                      textAlign: 'center',
                      padding: 8,
                      borderRadius: 10,
                      background: 'rgba(30, 41, 59, 0.5)',
                    }}
                  >
                    Chạm hoặc kéo bất kỳ vị trí nào để gửi tọa độ Tap / Swipe tới{' '}
                    <span className="mono">{device?.device_id}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div
                      style={{
                        background: 'rgba(15, 23, 42, 0.58)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: 14,
                        padding: '9px 11px',
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ fontSize: 10, color: '#38bdf8', fontWeight: 700 }}>
                        AIS-MAP LOGICAL FIXTURE
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>
                        {device ? device.name : 'No device selected'}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {device ? device.ios_version : 'Select a simulator from left panel'}
                      </div>
                    </div>

                    <div className="app-grid">
                      {HOME_APPS.map((app) => (
                        <div key={app.bundle} className="app-icon-tile">
                          <div className="app-icon-box" style={{ background: app.bg }}>
                            {app.icon}
                          </div>
                          <span className="app-icon-label">{app.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {screenState.inputHistory.length > 0 ? (
                    <div
                      style={{
                        background: 'rgba(2, 6, 23, 0.72)',
                        border: '1px solid rgba(56, 189, 248, 0.25)',
                        borderRadius: 10,
                        padding: '6px 9px',
                        fontSize: 10.5,
                      }}
                    >
                      <span style={{ color: '#38bdf8', fontWeight: 600 }}>Last text: </span>
                      <span className="mono">{screenState.inputHistory[screenState.inputHistory.length - 1]}</span>
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-around',
                      padding: '8px 10px',
                      borderRadius: 20,
                      background: 'rgba(255, 255, 255, 0.11)',
                      backdropFilter: 'blur(8px)',
                      marginBottom: 4,
                      fontSize: 17,
                    }}
                  >
                    <span>📞</span>
                    <span>🧭</span>
                    <span>💬</span>
                    <span>⚙️</span>
                  </div>
                </>
              )}
            </div>

            {/* Wait overlay */}
            {screenState.isWaiting ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(2, 6, 23, 0.6)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  zIndex: 12,
                  pointerEvents: 'none',
                }}
              >
                <Loader2 size={26} color="#38bdf8" className="spin" />
                <span className="badge badge-cyan">{screenState.waitLabel ?? 'Waiting...'}</span>
              </div>
            ) : null}

            {/* Swipe SVG overlay */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 9,
              }}
            >
              <defs>
                <marker
                  id="arrowHead"
                  markerWidth="4"
                  markerHeight="4"
                  refX="3"
                  refY="2"
                  orient="auto"
                >
                  <polygon points="0 0, 4 2, 0 4" fill="#38bdf8" />
                </marker>
              </defs>
              {swipeLines.map((line) => (
                <line
                  key={line.id}
                  x1={line.x1Pct}
                  y1={line.y1Pct}
                  x2={line.x2Pct}
                  y2={line.y2Pct}
                  stroke="#38bdf8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  markerEnd="url(#arrowHead)"
                />
              ))}
              {dragStart && dragCurrent ? (
                <line
                  x1={dragStart.xPct}
                  y1={dragStart.yPct}
                  x2={dragCurrent.xPct}
                  y2={dragCurrent.yPct}
                  stroke="#10b981"
                  strokeWidth="1.3"
                  strokeDasharray="2 1.5"
                  markerEnd="url(#arrowHead)"
                />
              ) : null}
            </svg>

            {/* Tap Ripples */}
            {ripples.map((r) => (
              <div
                key={r.id}
                className="tap-ripple"
                style={{ left: `${r.xPct}%`, top: `${r.yPct}%` }}
              />
            ))}

            <div className="home-indicator" />
          </div>
        </div>

        {screenState.lastScreenshotAt ? (
          <div
            style={{
              marginTop: 10,
              fontSize: 11.5,
              color: 'var(--accent-emerald)',
              textAlign: 'center',
            }}
          >
            Đã ghi nhận <span className="mono">get_screenshot</span> lúc{' '}
            {new Date(screenState.lastScreenshotAt).toLocaleTimeString()}
            {screenState.screenshotUrl ? (
              <a href={screenState.screenshotUrl} target="_blank" rel="noreferrer">
                <img
                  src={screenState.screenshotUrl}
                  alt="Ảnh chụp màn hình iPhone thật"
                  style={{
                    display: 'block',
                    margin: '8px auto 0',
                    maxWidth: 220,
                    width: '100%',
                    borderRadius: 14,
                    border: '1px solid var(--border, rgba(148,163,184,0.3))',
                  }}
                />
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
