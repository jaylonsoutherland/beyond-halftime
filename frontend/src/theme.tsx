import { Monitor, Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

const preferenceKey = 'bh-color-theme'
const systemQuery = '(prefers-color-scheme: dark)'
const options = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
] as const
type ThemePreference = typeof options[number]['value']

function readPreference():ThemePreference {
  try {
    const saved = localStorage.getItem(preferenceKey)
    return options.find(option => option.value === saved)?.value ?? 'system'
  } catch {return 'system'}
}

function applyTheme(preference:ThemePreference,darkSystem:boolean) {
  const theme = preference==='system' ? (darkSystem?'dark':'light') : preference
  document.documentElement.dataset.theme = theme
}

// Apply the saved theme before the first React render to avoid a flash.
export function initializeTheme() {
  applyTheme(readPreference(),window.matchMedia(systemQuery).matches)
}

export function ThemeControl() {
  const [preference,setPreference] = useState(readPreference)
  useEffect(()=>{
    const system = window.matchMedia(systemQuery)
    const update = () => applyTheme(preference, system.matches)
    update()
    system.addEventListener('change',update)
    return () => system.removeEventListener('change',update)
  },[preference])

  function choose(value:ThemePreference) {
    setPreference(value)
    applyTheme(value,window.matchMedia(systemQuery).matches)
    try {localStorage.setItem(preferenceKey,value)} catch { /* Keep the current choice for this view. */ }
  }
  return (
    <fieldset className="theme-control">
      <legend className="sr-only">Color theme</legend>
      {options.map(({ value, label, Icon }) => (
        <label key={value} title={label}>
          <input className="sr-only" type="radio" name="color-theme" value={value}
            checked={preference === value} onChange={() => choose(value)}/>
          <span className="theme-icon"><Icon size={18} aria-hidden="true"/></span>
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
