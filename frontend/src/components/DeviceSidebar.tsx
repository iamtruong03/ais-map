import { useState } from 'react'
import {
  Cpu,
  Info,
  RefreshCw,
  Search,
  Smartphone,
  Usb,
} from 'lucide-react'
import type { DeviceInfo } from '../types/api'

interface DeviceSidebarProps {
  devices: DeviceInfo[]
  selectedDeviceId: string
  simulatedCount: number
  physicalCount: number
  loading: boolean
  note?: string
  onSelectDevice: (deviceId: string) => void
  onRefresh: () => void
  onInspectDevice: (deviceId: string) => void
  onProbeDeviceId: (deviceId: string) => Promise<void>
}

export function DeviceSidebar({
  devices,
  selectedDeviceId,
  simulatedCount,
  physicalCount,
  loading,
  note,
  onSelectDevice,
  onRefresh,
  onInspectDevice,
  onProbeDeviceId,
}: DeviceSidebarProps) {
  const [probeId, setProbeId] = useState('IPHONE-USB-01')
  const [probing, setProbing] = useState(false)

  const handleProbe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!probeId.trim()) return
    setProbing(true)
    try {
      await onProbeDeviceId(probeId.trim())
    } finally {
      setProbing(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Smartphone size={15} color="#38bdf8" />
            <span>Thiết bị khả dụng</span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onRefresh}
            disabled={loading}
            title="Làm mới danh sách thiết bị"
          >
            <RefreshCw size={12} />
            Làm mới
          </button>
        </div>

        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="badge badge-cyan">Simulator: {simulatedCount}</span>
            <span className="badge">Physical: {physicalCount}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {devices.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', padding: '12px 4px' }}>
                {loading ? 'Đang tải danh sách thiết bị...' : 'Không tìm thấy thiết bị nào từ backend.'}
              </div>
            ) : (
              devices.map((device) => {
                const isSelected = device.device_id === selectedDeviceId
                const isOnline = device.status === 'online'
                return (
                  <div
                    key={device.device_id}
                    role="button"
                    tabIndex={0}
                    className={`device-card ${isSelected ? 'active' : ''}`}
                    onClick={() => onSelectDevice(device.device_id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectDevice(device.device_id)
                      }
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span className={`dot ${isOnline ? 'dot-online' : 'dot-offline'}`} />
                        <span className="mono" style={{ fontSize: 12.5, fontWeight: 700 }}>
                          {device.device_id}
                        </span>
                      </div>
                      <span className="badge badge-emerald">
                        {device.automation_ready ? 'Ready' : 'Not ready'}
                      </span>
                    </div>

                    <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {device.name}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        fontSize: 11.5,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{device.ios_version}</span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectDevice(device.device_id)
                          onInspectDevice(device.device_id)
                        }}
                        title="Gọi GET /api/v1/devices/{id}"
                      >
                        <Info size={11} />
                        Chi tiết
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {note ? (
            <div
              style={{
                fontSize: 11.5,
                color: 'var(--text-secondary)',
                background: 'rgba(56, 189, 248, 0.06)',
                border: '1px solid rgba(56, 189, 248, 0.18)',
                borderRadius: 9,
                padding: '8px 10px',
                lineHeight: 1.45,
              }}
            >
              <Cpu size={12} style={{ verticalAlign: '-2px', marginRight: 6, color: '#38bdf8' }} />
              {note}
            </div>
          ) : null}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Usb size={15} color="#f59e0b" />
            <span>Physical iOS Adapter (v0.1)</span>
          </div>
          <span className="badge badge-amber">Placeholder</span>
        </div>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Adapter <span className="mono">ios_windows</span> trên Windows ở bản v0.1 chưa tự động
            khám phá thiết bị vật lý (trả về <span className="mono">HTTP 501</span>). Bạn có thể thử
            probe một mã thiết bị bất kỳ để kiểm tra gateway routing:
          </div>
          <form onSubmit={handleProbe} style={{ display: 'flex', gap: 6 }}>
            <input
              className="input mono"
              value={probeId}
              onChange={(e) => setProbeId(e.target.value)}
              placeholder="VD: IPHONE-USB-01"
            />
            <button type="submit" className="btn btn-sm" disabled={probing || !probeId.trim()}>
              <Search size={12} />
              Probe
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
