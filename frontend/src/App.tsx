import { useCallback, useEffect, useState } from 'react'
import { Activity, Cpu, Moon, RefreshCw, ShieldCheck, Sun } from 'lucide-react'
import { ApiError, apiClient } from './api/client'
import { ActionControlPanel } from './components/ActionControlPanel'
import { ActivityConsole } from './components/ActivityConsole'
import { DeviceSidebar } from './components/DeviceSidebar'
import { SimulatorPhone } from './components/SimulatorPhone'
import type {
  ActionName,
  DeviceInfo,
  ExecutionLogEntry,
  HealthResponse,
  SimulatorScreenState,
  TaskRecord,
} from './types/api'

const DEFAULT_SCREEN_STATE: SimulatorScreenState = {
  activeApp: null,
  inputHistory: [],
  lastScreenshotAt: null,
  screenshotUrl: null,
  isWaiting: false,
  waitLabel: null,
  lastDeviceInfo: null,
}

type ThemeMode = 'dark' | 'light'

const THEME_STORAGE_KEY = 'ais-map-theme'

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark'
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme)
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [healthLatency, setHealthLatency] = useState<number | null>(null)
  const [healthError, setHealthError] = useState<string | null>(null)

  const [devices, setDevices] = useState<DeviceInfo[]>([])
  const [physicalCount, setPhysicalCount] = useState(0)
  const [devicesLoading, setDevicesLoading] = useState(true)

  const [selectedDeviceId, setSelectedDeviceId] = useState('')
  const [interactionMode, setInteractionMode] = useState<'tap' | 'swipe'>('tap')
  const [executionTarget, setExecutionTarget] = useState<'direct' | 'task'>('direct')
  const [busy, setBusy] = useState(false)

  const [screenByDevice, setScreenByDevice] = useState<Record<string, SimulatorScreenState>>({})
  const [syncedCoords, setSyncedCoords] = useState<{
    x?: number
    y?: number
    start_x?: number
    start_y?: number
    end_x?: number
    end_y?: number
  }>({})

  const [logs, setLogs] = useState<ExecutionLogEntry[]>([])
  const [tasks, setTasks] = useState<TaskRecord[]>([])
  const [tasksLoading, setTasksLoading] = useState(false)

  const pushLog = useCallback((entry: ExecutionLogEntry) => {
    setLogs((prev) => [entry, ...prev].slice(0, 80))
  }, [])

  const updateDeviceScreen = useCallback(
    (deviceId: string, updater: (prev: SimulatorScreenState) => SimulatorScreenState) => {
      setScreenByDevice((prev) => ({
        ...prev,
        [deviceId]: updater(prev[deviceId] ?? DEFAULT_SCREEN_STATE),
      }))
    },
    [],
  )

  const fetchHealth = useCallback(async () => {
    try {
      const { data, latencyMs } = await apiClient.getHealth()
      setHealth(data)
      setHealthLatency(latencyMs)
      setHealthError(null)
    } catch (err) {
      setHealth(null)
      setHealthLatency(null)
      setHealthError(err instanceof Error ? err.message : 'Backend unreachable')
    }
  }, [])

  const fetchDevices = useCallback(async () => {
    setDevicesLoading(true)
    try {
      const { data } = await apiClient.listDevices()
      setDevices(data.devices)
      setPhysicalCount(data.physical_count)
      setSelectedDeviceId((current) => {
        if (current && data.devices.some((d) => d.device_id === current)) {
          return current
        }
        return data.devices[0]?.device_id ?? ''
      })
    } catch (err) {
      pushLog({
        id: `${Date.now()}-devices-err`,
        source: 'direct',
        device_id: 'SYSTEM',
        action: 'get_device_info',
        parameters: {},
        ok: false,
        statusLabel: err instanceof ApiError ? `HTTP ${err.status}` : 'Error',
        latencyMs: 0,
        timestamp: new Date().toISOString(),
        payload: err instanceof ApiError ? err.payload : String(err),
      })
    } finally {
      setDevicesLoading(false)
    }
  }, [pushLog])

  const fetchTasks = useCallback(async () => {
    setTasksLoading(true)
    try {
      const { data } = await apiClient.listTasks()
      setTasks(data.tasks)
    } catch {
      // Keep existing tasks view if backend temporarily unavailable
    } finally {
      setTasksLoading(false)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    fetchHealth()
    fetchDevices()
    fetchTasks()
  }, [fetchHealth, fetchDevices, fetchTasks])

  const applyActionEffect = useCallback(
    (deviceId: string, action: ActionName, parameters: Record<string, unknown>) => {
      if (action === 'launch_app' && typeof parameters.bundle_id === 'string') {
        const bundleId = parameters.bundle_id
        updateDeviceScreen(deviceId, (prev) => ({ ...prev, activeApp: bundleId }))
      } else if (action === 'terminate_app') {
        updateDeviceScreen(deviceId, (prev) => ({ ...prev, activeApp: null }))
      } else if (action === 'input_text' && typeof parameters.text === 'string') {
        const text = parameters.text
        updateDeviceScreen(deviceId, (prev) => ({
          ...prev,
          inputHistory: [...prev.inputHistory.slice(-14), text],
        }))
      } else if (action === 'get_screenshot') {
        updateDeviceScreen(deviceId, (prev) => ({
          ...prev,
          lastScreenshotAt: new Date().toISOString(),
        }))
      }
    },
    [updateDeviceScreen],
  )

  const handleTriggerAction = useCallback(
    async (action: ActionName, parameters: Record<string, unknown>) => {
      if (!selectedDeviceId) return
      setBusy(true)
      const isWait = action === 'wait'
      const waitSec = typeof parameters.seconds === 'number' ? parameters.seconds : 1

      if (isWait) {
        updateDeviceScreen(selectedDeviceId, (prev) => ({
          ...prev,
          isWaiting: true,
          waitLabel: `Simulating wait (${waitSec}s)...`,
        }))
      }

      try {
        if (executionTarget === 'direct') {
          const { data, latencyMs } = await apiClient.executeAction(
            selectedDeviceId,
            action,
            parameters,
          )
          applyActionEffect(selectedDeviceId, action, parameters)
          const shotUrl = data.result?.screenshot_url
          if (typeof shotUrl === 'string') {
            updateDeviceScreen(selectedDeviceId, (prev) => ({
              ...prev,
              screenshotUrl: `${shotUrl}?t=${Date.now()}`,
            }))
          }
          pushLog({
            id: `${Date.now()}-${Math.random()}`,
            source: 'direct',
            device_id: selectedDeviceId,
            action,
            parameters,
            ok: true,
            statusLabel: data.status,
            latencyMs,
            timestamp: data.executed_at,
            payload: data,
          })
        } else {
          const { data, latencyMs } = await apiClient.createTask(
            selectedDeviceId,
            action,
            parameters,
          )
          applyActionEffect(selectedDeviceId, action, parameters)
          pushLog({
            id: `${Date.now()}-${Math.random()}`,
            source: 'task',
            device_id: selectedDeviceId,
            action,
            parameters,
            ok: true,
            statusLabel: data.status,
            latencyMs,
            timestamp: data.created_at,
            payload: data,
          })
          setTimeout(() => {
            fetchTasks()
          }, 150)
        }
      } catch (err) {
        const statusLabel = err instanceof ApiError ? `HTTP ${err.status}` : 'Network Error'
        pushLog({
          id: `${Date.now()}-${Math.random()}`,
          source: executionTarget,
          device_id: selectedDeviceId,
          action,
          parameters,
          ok: false,
          statusLabel,
          latencyMs: 0,
          timestamp: new Date().toISOString(),
          payload: err instanceof ApiError ? err.payload : String(err),
        })
      } finally {
        if (isWait) {
          setTimeout(() => {
            updateDeviceScreen(selectedDeviceId, (prev) => ({
              ...prev,
              isWaiting: false,
              waitLabel: null,
            }))
          }, Math.min(waitSec * 1000, 1200))
        }
        setBusy(false)
      }
    },
    [
      applyActionEffect,
      executionTarget,
      fetchTasks,
      pushLog,
      selectedDeviceId,
      updateDeviceScreen,
    ],
  )

  const handleInspectDevice = useCallback(
    async (deviceId: string) => {
      try {
        const { data, latencyMs } = await apiClient.getDevice(deviceId)
        updateDeviceScreen(deviceId, (prev) => ({ ...prev, lastDeviceInfo: data }))
        pushLog({
          id: `${Date.now()}-${Math.random()}`,
          source: 'direct',
          device_id: deviceId,
          action: 'get_device_info',
          parameters: { endpoint: `GET /api/v1/devices/${deviceId}` },
          ok: true,
          statusLabel: '200 OK',
          latencyMs,
          timestamp: new Date().toISOString(),
          payload: data,
        })
      } catch (err) {
        pushLog({
          id: `${Date.now()}-${Math.random()}`,
          source: 'direct',
          device_id: deviceId,
          action: 'get_device_info',
          parameters: { endpoint: `GET /api/v1/devices/${deviceId}` },
          ok: false,
          statusLabel: err instanceof ApiError ? `HTTP ${err.status}` : 'Error',
          latencyMs: 0,
          timestamp: new Date().toISOString(),
          payload: err instanceof ApiError ? err.payload : String(err),
        })
      }
    },
    [pushLog, updateDeviceScreen],
  )

  const selectedDevice = devices.find((d) => d.device_id === selectedDeviceId) ?? null
  const currentScreen = screenByDevice[selectedDeviceId] ?? DEFAULT_SCREEN_STATE

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Cpu size={19} />
          </div>
          <div>
            <div className="brand-title">
              <span>AIS-MAP Control Studio</span>
              <span className="badge badge-cyan">v0.1.0</span>
            </div>
            <div className="brand-subtitle">
              Windows-first Mobile Automation Workbench • Physical iPhone over USB
            </div>
          </div>
        </div>

        <div className="topbar-right">
          <div className="segmented" role="group" aria-label="Chọn giao diện sáng tối">
            <button
              type="button"
              className={theme === 'light' ? 'active' : ''}
              onClick={() => setTheme('light')}
              title="Giao diện sáng"
            >
              <Sun size={13} />
              Sáng
            </button>
            <button
              type="button"
              className={theme === 'dark' ? 'active' : ''}
              onClick={() => setTheme('dark')}
              title="Giao diện tối"
            >
              <Moon size={13} />
              Tối
            </button>
          </div>
          {health ? (
            <span className="badge badge-emerald">
              <span className="dot dot-online" />
              Backend {health.status} ({healthLatency}ms)
            </span>
          ) : (
            <span className="badge badge-rose">
              <span className="dot dot-offline" />
              {healthError ?? 'Disconnected'}
            </span>
          )}
          <span className="badge">
            <ShieldCheck size={12} color="#38bdf8" />
            127.0.0.1:8000
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              fetchHealth()
              fetchDevices()
              fetchTasks()
            }}
          >
            <RefreshCw size={12} />
            Sync All
          </button>
          <a
            href="http://127.0.0.1:8000/docs"
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm"
            style={{ textDecoration: 'none' }}
          >
            <Activity size={12} />
            Swagger API
          </a>
        </div>
      </header>

      <main className="workspace-grid">
        <DeviceSidebar
          devices={devices}
          selectedDeviceId={selectedDeviceId}
          physicalCount={physicalCount}
          loading={devicesLoading}
          onSelectDevice={setSelectedDeviceId}
          onRefresh={fetchDevices}
          onInspectDevice={handleInspectDevice}
          onProbeDeviceId={handleInspectDevice}
        />

        <SimulatorPhone
          device={selectedDevice}
          screenState={currentScreen}
          interactionMode={interactionMode}
          executionTarget={executionTarget}
          busy={busy}
          onChangeInteractionMode={setInteractionMode}
          onChangeExecutionTarget={setExecutionTarget}
          onTriggerAction={handleTriggerAction}
          onCoordinatesPreview={setSyncedCoords}
        />

        <div className="console-column">
          <ActionControlPanel
            device={selectedDevice}
            executionTarget={executionTarget}
            busy={busy}
            syncedCoords={syncedCoords}
            onExecute={handleTriggerAction}
          />
          <ActivityConsole
            logs={logs}
            tasks={tasks}
            tasksLoading={tasksLoading}
            onClearLogs={() => setLogs([])}
            onRefreshTasks={fetchTasks}
          />
        </div>
      </main>
    </div>
  )
}

export default App
