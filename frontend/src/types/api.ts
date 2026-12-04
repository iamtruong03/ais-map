export type ActionName =
  | 'get_device_info'
  | 'get_screenshot'
  | 'tap'
  | 'swipe'
  | 'input_text'
  | 'launch_app'
  | 'terminate_app'
  | 'wait'

export interface HealthResponse {
  system: string
  status: string
  version: string
  environment: string
}

export interface DeviceInfo {
  device_id: string
  name: string
  platform: string
  ios_version: string
  model: string
  status: string
  device_type: 'simulator' | 'physical' | string
  automation_ready: boolean
  readiness_detail?: string
  supported_actions?: ActionName[]
}

export interface DeviceListResponse {
  total: number
  physical_count: number
  devices: DeviceInfo[]
}

export interface ActionExecutionResult {
  device_id: string
  device_name: string
  action: ActionName
  parameters: Record<string, unknown>
  status: string
  execution_mode: string
  executed_at: string
  result?: Record<string, unknown>
}

export interface TaskRecord {
  task_id: string
  device_id: string
  action: ActionName
  parameters: Record<string, unknown>
  status: 'queued' | 'running' | 'succeeded' | 'failed' | string
  result: ActionExecutionResult | null
  error: string | null
  created_at: string
  finished_at: string | null
}

export interface TaskListResponse {
  total: number
  tasks: TaskRecord[]
}

export interface ExecutionLogEntry {
  id: string
  source: 'direct' | 'task'
  device_id: string
  action: ActionName
  parameters: Record<string, unknown>
  ok: boolean
  statusLabel: string
  latencyMs: number
  timestamp: string
  payload: unknown
}

export interface SimulatorScreenState {
  activeApp: string | null
  inputHistory: string[]
  lastScreenshotAt: string | null
  screenshotUrl: string | null
  isWaiting: boolean
  waitLabel: string | null
  lastDeviceInfo: DeviceInfo | null
}
