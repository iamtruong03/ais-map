import type {
  ActionExecutionResult,
  ActionName,
  DeviceInfo,
  DeviceListResponse,
  HealthResponse,
  TaskListResponse,
  TaskRecord,
} from '../types/api'

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export class ApiError extends Error {
  status: number
  payload: unknown

  constructor(message: string, status: number, payload: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; latencyMs: number }> {
  const started = performance.now()
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const latencyMs = Math.round(performance.now() - started)

  let body: unknown = null
  const text = await response.text()
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }

  if (!response.ok) {
    const detail =
      typeof body === 'object' && body !== null && 'detail' in body
        ? String((body as { detail: unknown }).detail)
        : `HTTP ${response.status}`
    throw new ApiError(detail, response.status, body)
  }

  return { data: body as T, latencyMs }
}

export const apiClient = {
  getHealth: () => requestJson<HealthResponse>('/health'),

  listDevices: () => requestJson<DeviceListResponse>('/api/v1/devices'),

  getDevice: (deviceId: string) =>
    requestJson<DeviceInfo>(`/api/v1/devices/${encodeURIComponent(deviceId)}`),

  executeAction: (
    deviceId: string,
    action: ActionName,
    parameters: Record<string, unknown>,
  ) =>
    requestJson<ActionExecutionResult>(
      `/api/v1/devices/${encodeURIComponent(deviceId)}/actions`,
      {
        method: 'POST',
        body: JSON.stringify({ action, parameters }),
      },
    ),

  createTask: (
    deviceId: string,
    action: ActionName,
    parameters: Record<string, unknown>,
  ) =>
    requestJson<TaskRecord>('/api/v1/tasks', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, action, parameters }),
    }),

  listTasks: () => requestJson<TaskListResponse>('/api/v1/tasks'),

  getTask: (taskId: string) =>
    requestJson<TaskRecord>(`/api/v1/tasks/${encodeURIComponent(taskId)}`),
}
