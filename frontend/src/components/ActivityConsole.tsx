import { useState } from 'react'
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ListChecks,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react'
import type { ExecutionLogEntry, TaskRecord } from '../types/api'

interface ActivityConsoleProps {
  logs: ExecutionLogEntry[]
  tasks: TaskRecord[]
  tasksLoading: boolean
  onClearLogs: () => void
  onRefreshTasks: () => void
}

export function ActivityConsole({
  logs,
  tasks,
  tasksLoading,
  onClearLogs,
  onRefreshTasks,
}: ActivityConsoleProps) {
  const [activeTab, setActiveTab] = useState<'logs' | 'tasks'>('logs')
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="panel" style={{ marginTop: 14 }}>
      <div className="panel-header">
        <div className="segmented">
          <button
            type="button"
            className={activeTab === 'logs' ? 'active' : ''}
            onClick={() => setActiveTab('logs')}
          >
            <Activity size={13} />
            Lịch sử thực thi ({logs.length})
          </button>
          <button
            type="button"
            className={activeTab === 'tasks' ? 'active' : ''}
            onClick={() => setActiveTab('tasks')}
          >
            <ListChecks size={13} />
            Task Queue ({tasks.length})
          </button>
        </div>

        {activeTab === 'logs' ? (
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClearLogs}
            disabled={logs.length === 0}
          >
            <Trash2 size={12} />
            Xóa log
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-sm"
            onClick={onRefreshTasks}
            disabled={tasksLoading}
          >
            <RefreshCw size={12} />
            Đồng bộ
          </button>
        )}
      </div>

      <div className="panel-body">
        {activeTab === 'logs' ? (
          logs.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', padding: '14px 4px' }}>
              Chưa có hành động nào được gửi. Hãy click lên màn hình iPhone giả lập hoặc dùng bảng
              điều khiển phía trên.
            </div>
          ) : (
            <div className="log-list">
              {logs.map((entry) => {
                const isOpen = !!expandedIds[entry.id]
                return (
                  <div key={entry.id} className="log-item">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                      onClick={() => toggleExpand(entry.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        {entry.ok ? (
                          <CheckCircle2 size={14} color="#10b981" />
                        ) : (
                          <XCircle size={14} color="#f43f5e" />
                        )}
                        <span className="mono" style={{ fontWeight: 700 }}>
                          {entry.action}
                        </span>
                        <span className="badge mono">{entry.device_id}</span>
                        <span className={`badge ${entry.source === 'direct' ? 'badge-cyan' : 'badge-emerald'}`}>
                          {entry.source}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          {entry.latencyMs}ms
                        </span>
                        <span className={`badge ${entry.ok ? 'badge-emerald' : 'badge-rose'}`}>
                          {entry.statusLabel}
                        </span>
                      </div>
                    </div>

                    <div
                      className="mono"
                      style={{
                        marginTop: 5,
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        paddingLeft: 20,
                      }}
                    >
                      params: {JSON.stringify(entry.parameters)} •{' '}
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </div>

                    {isOpen ? (
                      <pre className="json-pre">{JSON.stringify(entry.payload, null, 2)}</pre>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )
        ) : tasks.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', padding: '14px 4px' }}>
            Hàng đợi Task đang trống. Chuyển sang chế độ <span className="mono">Task Queue</span> để
            tạo task bất đồng bộ qua <span className="mono">POST /api/v1/tasks</span>.
          </div>
        ) : (
          <div className="log-list">
            {[...tasks].reverse().map((task) => {
              const isOpen = !!expandedIds[task.task_id]
              const badgeClass =
                task.status === 'succeeded'
                  ? 'badge-emerald'
                  : task.status === 'failed'
                    ? 'badge-rose'
                    : 'badge-amber'
              return (
                <div key={task.task_id} className="log-item">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      cursor: 'pointer',
                    }}
                    onClick={() => toggleExpand(task.task_id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {task.action}
                      </span>
                      <span className="badge mono">{task.device_id}</span>
                    </div>
                    <span className={`badge ${badgeClass}`}>{task.status}</span>
                  </div>

                  <div
                    className="mono"
                    style={{
                      marginTop: 5,
                      fontSize: 11,
                      color: 'var(--text-secondary)',
                      paddingLeft: 20,
                    }}
                  >
                    id: {task.task_id}
                  </div>

                  {isOpen ? (
                    <pre className="json-pre">{JSON.stringify(task, null, 2)}</pre>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
