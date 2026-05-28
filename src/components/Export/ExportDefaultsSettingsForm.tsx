import { useEffect, useMemo, useState } from 'react'
import * as configService from '../../services/config'
import { ExportDateRangeDialog } from './ExportDateRangeDialog'
import {
  createDefaultExportDateRangeSelection,
  getExportDateRangeLabel,
  resolveExportDateRangeConfig,
  serializeExportDateRangeConfig,
  type ExportDateRangeSelection
} from '../../utils/exportDateRange'
import './ExportDefaultsSettingsForm.scss'

export interface ExportDefaultsSettingsPatch {
  format?: string
  avatars?: boolean
  dateRange?: ExportDateRangeSelection
  fileNamingMode?: configService.ExportFileNamingMode
  media?: configService.ExportDefaultMediaConfig
  voiceAsText?: boolean
  excelCompactColumns?: boolean
  concurrency?: number
}

interface ExportDefaultsSettingsFormProps {
  onNotify?: (text: string, success: boolean) => void
  onDefaultsChanged?: (patch: ExportDefaultsSettingsPatch) => void
  layout?: 'stacked' | 'split'
}

export function ExportDefaultsSettingsForm({
  onNotify,
  onDefaultsChanged,
  layout = 'stacked'
}: ExportDefaultsSettingsFormProps) {
  const [isExportDateRangeDialogOpen, setIsExportDateRangeDialogOpen] = useState(false)
  const [exportDefaultFormat, setExportDefaultFormat] = useState('txt')
  const [exportDefaultAvatars, setExportDefaultAvatars] = useState(true)
  const [exportDefaultDateRange, setExportDefaultDateRange] = useState<ExportDateRangeSelection>(() => createDefaultExportDateRangeSelection())
  const [exportDefaultVoiceAsText, setExportDefaultVoiceAsText] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [savedFormat, savedAvatars, savedDateRange, savedVoiceAsText] = await Promise.all([
        configService.getExportDefaultFormat(),
        configService.getExportDefaultAvatars(),
        configService.getExportDefaultDateRange(),
        configService.getExportDefaultVoiceAsText()
      ])

      if (cancelled) return

      setExportDefaultFormat('txt')
      if (savedFormat !== 'txt') {
        await configService.setExportDefaultFormat('txt')
        onDefaultsChanged?.({ format: 'txt' })
      }
      setExportDefaultAvatars(savedAvatars ?? true)
      setExportDefaultDateRange(resolveExportDateRangeConfig(savedDateRange))
      setExportDefaultVoiceAsText(savedVoiceAsText ?? false)
    })()

    return () => {
      cancelled = true
    }
  }, [onDefaultsChanged])

  const exportDateRangeLabel = useMemo(() => getExportDateRangeLabel(exportDefaultDateRange), [exportDefaultDateRange])

  const notify = (text: string, success = true) => {
    onNotify?.(text, success)
  }

  return (
    <div className={`export-defaults-settings-form ${layout === 'split' ? 'layout-split' : 'layout-stacked'}`}>
      <div className="form-group format-setting-group">
        <div className="form-copy">
          <label>聊天消息默认导出格式</label>
          <span className="form-hint">已固定为 TXT（UTF-8）</span>
        </div>
        <div className="form-control">
          <div className="format-grid">
            <div className={`format-card ${exportDefaultFormat === 'txt' ? 'active' : ''}`} aria-label="默认导出格式 TXT">
              <span className="format-label">TXT</span>
              <span className="format-desc">纯文本，UTF-8 编码</span>
            </div>
          </div>
        </div>
      </div>

      <div className="form-group">
        <div className="form-copy">
          <label>聊天消息导出带头像</label>
          <span className="form-hint">开启后导出的聊天消息文件会附带头像信息。</span>
        </div>
        <div className="form-control">
          <div className="log-toggle-line">
            <span className="log-status">{exportDefaultAvatars ? '已开启' : '已关闭'}</span>
            <label className="switch" htmlFor="shared-export-default-avatars">
              <input
                id="shared-export-default-avatars"
                className="switch-input"
                type="checkbox"
                checked={exportDefaultAvatars}
                onChange={async (e) => {
                  const enabled = e.target.checked
                  setExportDefaultAvatars(enabled)
                  await configService.setExportDefaultAvatars(enabled)
                  onDefaultsChanged?.({ avatars: enabled })
                  notify(enabled ? '已开启聊天消息导出带头像' : '已关闭聊天消息导出带头像', true)
                }}
              />
              <span className="switch-slider" />
            </label>
          </div>
        </div>
      </div>

      <div className="form-group">
        <div className="form-copy">
          <label>默认导出时间范围</label>
          <span className="form-hint">控制导出页面默认时间筛选范围。</span>
        </div>
        <div className="form-control">
          <div className="settings-time-range-field">
            <button
              type="button"
              className={`settings-time-range-trigger ${isExportDateRangeDialogOpen ? 'open' : ''}`}
              onClick={() => {
                setIsExportDateRangeDialogOpen(true)
              }}
            >
              <span className="settings-time-range-value">{exportDateRangeLabel}</span>
              <span className="settings-time-range-arrow">&gt;</span>
            </button>
          </div>
        </div>
      </div>

      <ExportDateRangeDialog
        open={isExportDateRangeDialogOpen}
        value={exportDefaultDateRange}
        onClose={() => setIsExportDateRangeDialogOpen(false)}
        onConfirm={async (nextSelection) => {
          setExportDefaultDateRange(nextSelection)
          await configService.setExportDefaultDateRange(serializeExportDateRangeConfig(nextSelection))
          onDefaultsChanged?.({ dateRange: nextSelection })
          notify('已更新默认导出时间范围', true)
          setIsExportDateRangeDialogOpen(false)
        }}
      />

      <div className="form-group">
        <div className="form-copy">
          <label>默认语音转文字</label>
          <span className="form-hint">导出时默认将语音消息转写为文本。</span>
        </div>
        <div className="form-control">
          <div className="log-toggle-line">
            <span className="log-status">{exportDefaultVoiceAsText ? '已开启' : '已关闭'}</span>
            <label className="switch" htmlFor="shared-export-default-voice-as-text">
              <input
                id="shared-export-default-voice-as-text"
                className="switch-input"
                type="checkbox"
                checked={exportDefaultVoiceAsText}
                onChange={async (e) => {
                  const enabled = e.target.checked
                  setExportDefaultVoiceAsText(enabled)
                  await configService.setExportDefaultVoiceAsText(enabled)
                  onDefaultsChanged?.({ voiceAsText: enabled })
                  notify(enabled ? '已开启默认语音转文字' : '已关闭默认语音转文字', true)
                }}
              />
              <span className="switch-slider" />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
