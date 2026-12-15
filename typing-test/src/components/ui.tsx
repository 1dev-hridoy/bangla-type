import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Button({
  variant = 'default',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline' | 'secondary' }) {
  return <button data-slot="button" data-variant={variant} className={`btn btn-${variant} ${className}`} {...props} />
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-slot="card" className={`card ${className}`}>
      {children}
    </div>
  )
}

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span data-slot="badge" className="badge">
      {children}
    </span>
  )
}

interface ToggleGroupProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  label: string
}

export function ToggleGroup<T extends string>({ value, onChange, options, label }: ToggleGroupProps<T>) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div data-slot="toggle-group" className="toggle-group" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            data-slot="toggle-group-item"
            data-state={value === option.value ? 'on' : 'off'}
            aria-pressed={value === option.value}
            className="toggle-item"
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Slider({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (value: number) => void
  label: string
}) {
  return (
    <label className="field slider-field">
      <span className="field-label">{label}</span>
      <input
        data-slot="slider"
        type="range"
        min={0}
        max={100}
        value={value}
        style={{ '--p': `${value}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
