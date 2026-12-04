import { useState } from 'react'
import {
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
  physicalCount: number
  loading: boolean
  onSelectDevice: (deviceId: string) => void
  onRefresh: () => void
  onInspectDevice: (deviceId: string) => void
  onProbeDeviceId: (deviceId: string) => Promise<void>
}

export function DeviceSidebar({
  devices,
  selectedDeviceId,
  physicalCount,
  loading,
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
            <span className="badge">Physical: {physicalCount}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {devices.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', padding: '12px 4px' }}>
                {loading ? 'Đang tải danh sách thiết bị...' : 'Không tìm thấy iPhone. Cắm cáp USB, mở khóa máy và chọn "Tin cậy" máy tính này.'}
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
                      <span
                        className={`badge ${
                          device.automation_ready
                            ? 'badge-emerald'
                            : (device.supported_actions?.length ?? 0) > 2
                              ? 'badge-cyan'
                              : 'badge-amber'
                        }`}
                        title={device.supported_actions?.join(', ') ?? device.readiness_detail}
                      >
                        {device.automation_ready
                          ? 'Ready'
                          : (device.supported_actions?.length ?? 0) > 2
                            ? 'Partial'
                            : 'Not ready'}
                      </span>
                    </div>

                    <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {device.name}
                    </div>

                    {device.readiness_detail ? (
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {device.readiness_detail}
                      </div>
                    ) : null}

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
            Adapter <span className="mono">ios_windows</span> phát hiện iPhone qua USB (usbmux) và đọc
            thông tin cơ bản. Thao tác UI trên máy thật chưa được hỗ trợ (trả về{' '}
            <span className="mono">HTTP 501</span>). Probe một UDID để kiểm tra:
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
