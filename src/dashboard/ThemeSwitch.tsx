import { THEMES, useTheme } from './theme'

export function ThemeSwitch() {
  const [theme, setTheme] = useTheme()
  return (
    <div className="dz-theme" role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={theme === t.id ? 'is-on' : ''} onClick={() => setTheme(t.id)}>
          <span className={`dz-theme__sw dz-theme__sw--${t.id}`} aria-hidden="true" />{t.label}
        </button>
      ))}
    </div>
  )
}
