import { useEffect, useState } from 'react'
import {
  AppWindow,
  Camera,
  Clock,
  Hand,
  Info,
  Keyboard,
  Move,
  Play,
  PowerOff,
  Sliders,
} from 'lucide-react'
import type { ActionName, DeviceInfo } from '../types/api'

interface ActionControlPanelProps {
  device: DeviceInfo | null
  executionTarget: 'direct' | 'task'
  busy: boolean
  syncedCoords: {
    x?: number
    y?: number
    start_x?: number
    start_y?: number
    end_x?: number
    end_y?: number
  }
  onExecute: (action: ActionName, parameters: Record<string, unknown>) => Promise<void>
}

const BUNDLE_PRESETS = [
  { label: 'Settings (com.apple.Preferences)', value: 'com.apple.Preferences' },
  { label: 'Safari (com.apple.mobilesafari)', value: 'com.apple.mobilesafari' },
  { label: 'Camera (com.apple.camera)', value: 'com.apple.camera' },
  { label: 'Notes (com.apple.mobilenotes)', value: 'com.apple.mobilenotes' },
  { label: 'AIS Demo (com.ais.map.demo)', value: 'com.ais.map.demo' },
]

export function ActionControlPanel({
  device,
  executionTarget,
  busy,
  syncedCoords,
  onExecute,
}: ActionControlPanelProps) {
  const [tapX, setTapX] = useState(195)
  const [tapY, setTapY] = useState(422)

  const [startX, setStartX] = useState(195)
  const [startY, setStartY] = useState(650)
  const [endX, setEndX] = useState(195)
  const [endY, setEndY] = useState(220)

  const [inputText, setInputText] = useState('Hello AIS-MAP!')
  const [bundleId, setBundleId] = useState('com.apple.Preferences')
  const [waitSeconds, setWaitSeconds] = useState(1.5)

  useEffect(() => {
    if (typeof syncedCoords.x === 'number') setTapX(syncedCoords.x)
    if (typeof syncedCoords.y === 'number') setTapY(syncedCoords.y)
    if (typeof syncedCoords.start_x === 'number') setStartX(syncedCoords.start_x)
    if (typeof syncedCoords.start_y === 'number') setStartY(syncedCoords.start_y)
    if (typeof syncedCoords.end_x === 'number') setEndX(syncedCoords.end_x)
    if (typeof syncedCoords.end_y === 'number') setEndY(syncedCoords.end_y)
  }, [syncedCoords])

  const disabled = !device || busy

  const actionButtonLabel = executionTarget === 'direct' ? 'Thực thi' : 'Tạo Task'

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Sliders size={15} color="#38bdf8" />
          <span>Bảng điều khiển hành động</span>
        </div>
        <span className={`badge ${executionTarget === 'direct' ? 'badge-cyan' : 'badge-emerald'}`}>
          {executionTarget === 'direct' ? 'POST /actions' : 'POST /tasks'}
        </span>
      </div>

      <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        {/* Quick utility actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm"
            disabled={disabled}
            onClick={() => onExecute('get_device_info', {})}
          >
            <Info size={13} />
            Device Info
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={disabled}
            onClick={() => onExecute('get_screenshot', {})}
          >
            <Camera size={13} />
            Screenshot
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={disabled}
            onClick={() => onExecute('wait', { seconds: waitSeconds })}
          >
            <Clock size={13} />
            Wait ({waitSeconds}s)
          </button>
        </div>

        {/* Tap */}
        <div className="action-section">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Hand size={13} color="#38bdf8" />
              Tap tọa độ
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={disabled}
              onClick={() => onExecute('tap', { x: Number(tapX), y: Number(tapY) })}
            >
              <Play size={11} />
              {actionButtonLabel} Tap
            </button>
          </div>
          <div className="field-grid-2">
            <div>
              <label className="field-label">X (0–390)</label>
              <input
                type="number"
                className="input mono"
                value={tapX}
                onChange={(e) => setTapX(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="field-label">Y (0–844)</label>
              <input
                type="number"
                className="input mono"
                value={tapY}
                onChange={(e) => setTapY(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Swipe */}
        <div className="action-section">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Move size={13} color="#10b981" />
              Swipe cử chỉ
            </span>
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              disabled={disabled}
              onClick={() =>
                onExecute('swipe', {
                  start_x: Number(startX),
                  start_y: Number(startY),
                  end_x: Number(endX),
                  end_y: Number(endY),
                })
              }
            >
              <Play size={11} />
              {actionButtonLabel} Swipe
            </button>
          </div>

          <div className="field-grid-2">
            <div>
              <label className="field-label">Start X / Y</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="number"
                  className="input mono"
                  value={startX}
                  onChange={(e) => setStartX(Number(e.target.value))}
                />
                <input
                  type="number"
                  className="input mono"
                  value={startY}
                  onChange={(e) => setStartY(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <label className="field-label">End X / Y</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="number"
                  className="input mono"
                  value={endX}
                  onChange={(e) => setEndX(Number(e.target.value))}
                />
                <input
                  type="number"
                  className="input mono"
                  value={endY}
                  onChange={(e) => setEndY(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setStartX(195)
                setStartY(680)
                setEndX(195)
                setEndY(220)
              }}
            >
              Cuộn lên
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setStartX(195)
                setStartY(220)
                setEndX(195)
                setEndY(680)
              }}
            >
              Cuộn xuống
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setStartX(340)
                setStartY(420)
                setEndX(40)
                setEndY(420)
              }}
            >
              Vuốt trái
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setStartX(40)
                setStartY(420)
                setEndX(340)
                setEndY(420)
              }}
            >
              Vuốt phải
            </button>
          </div>
        </div>

        {/* Input Text */}
        <div className="action-section">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Keyboard size={13} color="#818cf8" />
              Nhập văn bản (input_text)
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={disabled}
              onClick={() => onExecute('input_text', { text: inputText })}
            >
              <Play size={11} />
              Gửi Text
            </button>
          </div>
          <input
            type="text"
            className="input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Nhập chuỗi text muốn gửi tới thiết bị..."
          />
        </div>

        {/* Launch / Terminate App */}
        <div className="action-section">
          <span style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AppWindow size={13} color="#f59e0b" />
            Quản lý ứng dụng (Launch / Terminate)
          </span>

          <select
            className="select"
            value={BUNDLE_PRESETS.some((b) => b.value === bundleId) ? bundleId : ''}
            onChange={(e) => {
              if (e.target.value) setBundleId(e.target.value)
            }}
          >
            {BUNDLE_PRESETS.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {preset.label}
              </option>
            ))}
            <option value="">-- Hoặc nhập Bundle ID tùy chỉnh bên dưới --</option>
          </select>

          <input
            type="text"
            className="input mono"
            value={bundleId}
            onChange={(e) => setBundleId(e.target.value)}
            placeholder="com.example.app"
          />

          <div className="field-grid-2">
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              disabled={disabled || !bundleId.trim()}
              onClick={() => onExecute('launch_app', { bundle_id: bundleId.trim() })}
            >
              <Play size={12} />
              Launch App
            </button>
            <button
              type="button"
              className="btn btn-rose btn-sm"
              disabled={disabled || !bundleId.trim()}
              onClick={() => onExecute('terminate_app', { bundle_id: bundleId.trim() })}
            >
              <PowerOff size={12} />
              Terminate App
            </button>
          </div>
        </div>

        {/* Wait Duration */}
        <div className="action-section">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={13} color="#38bdf8" />
              Tham số Wait (giây)
            </span>
            <input
              type="number"
              step="0.5"
              min="0.1"
              max="30"
              className="input mono"
              style={{ width: 95 }}
              value={waitSeconds}
              onChange={(e) => setWaitSeconds(Number(e.target.value))}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
