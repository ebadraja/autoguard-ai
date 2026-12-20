import { Settings } from 'lucide-react'
import { useViewMode } from '../../hooks/useViewMode'
import { playAlert } from '../../core/sound'
import { usePrefs } from '../../store/usePrefs'
import { Dropdown } from '../ui/Dropdown'
import { Segmented } from '../ui/Segmented'
import { ICON_BUTTON, VIEWS } from './styles'

const UNITS = [
  { id: 'metric', label: '°C, km' },
  { id: 'imperial', label: '°F, miles' },
] as const
const THEMES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
] as const
const SOUND = [
  { id: 'off', label: 'Off' },
  { id: 'on', label: 'On' },
] as const

export function SettingsMenu() {
  const { units, theme, sound, set } = usePrefs()
  const { mode, choose } = useViewMode()
  return (
    <Dropdown label="Settings" triggerClass={ICON_BUTTON} panelClass="w-80" trigger={<Settings size={20} aria-hidden="true" />}>
      {(close) => (
        <>
          <h2 className="px-3 py-2 text-h3">Settings</h2>
          <Segmented label="Units" options={UNITS} value={units} onChange={(value) => set({ units: value })} />
          <Segmented label="Theme" options={THEMES} value={theme} onChange={(value) => set({ theme: value })} />
          <Segmented
            label="Alert sound"
            options={SOUND}
            value={sound ? 'on' : 'off'}
            onChange={(value) => {
              set({ sound: value === 'on' })
              if (value === 'on') playAlert()
            }}
          />
          {mode === 'mobile' && (
            <Segmented
              label="View"
              options={VIEWS}
              value={mode}
              onChange={(value) => {
                choose(value)
                close()
              }}
            />
          )}
          <p className="px-3 py-2 text-small text-text-muted">These go back to normal when you refresh the page.</p>
        </>
      )}
    </Dropdown>
  )
}
