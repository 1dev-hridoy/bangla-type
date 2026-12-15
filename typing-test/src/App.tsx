import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import core from './lib/bangla-core.js'
import { COMMON_WORDS, CONJUNCT_WORDS, SENTENCES, numberWords, shuffle } from './lib/words'
import { Badge, Button, Card, Slider, ToggleGroup } from './components/ui'

type Layout = 'avro' | 'bijoy'
type Practice = 'words' | 'sentences' | 'conjunct' | 'numbers' | 'custom'

const KEY_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']

function buildPassage(practice: Practice, customText: string): string[] {
  if (practice === 'sentences') return shuffle(SENTENCES).slice(0, 8).join(' ').split(/\s+/)
  if (practice === 'conjunct') return shuffle(CONJUNCT_WORDS).concat(shuffle(CONJUNCT_WORDS))
  if (practice === 'numbers') return numberWords(60)
  if (practice === 'custom') {
    const words = customText.trim().split(/\s+/).filter(Boolean)
    return words.length ? words : shuffle(COMMON_WORDS).slice(0, 60)
  }
  return shuffle(COMMON_WORDS).concat(shuffle(COMMON_WORDS)).slice(0, 90)
}

function graphemes(text: string): string[] {
  const segmenter = new Intl.Segmenter('bn', { granularity: 'grapheme' })
  return [...segmenter.segment(text)].map((part) => part.segment)
}

export default function App() {
  const [layout, setLayout] = useState<Layout>('avro')
  const [practice, setPractice] = useState<Practice>('words')
  const [duration, setDuration] = useState('60')
  const [customText, setCustomText] = useState('')
  const [words, setWords] = useState<string[]>(() => buildPassage('words', ''))
  const [wordIndex, setWordIndex] = useState(0)
  const [raw, setRaw] = useState('')
  const [history, setHistory] = useState<{ raw: string; typed: string }[]>([])
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [timeLeft, setTimeLeft] = useState(60)
  const [finished, setFinished] = useState(false)
  const [pressedKey, setPressedKey] = useState('')
  const [soundOn, setSoundOn] = useState(true)
  const [volume, setVolume] = useState(70)
  const [focused, setFocused] = useState(false)
  const [shiftY, setShiftY] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const passageRef = useRef<HTMLDivElement>(null)
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([])
  const audioRef = useRef<AudioContext | null>(null)

  const convert = useCallback(
    (keys: string) => (layout === 'avro' ? core.avroConvert(keys) : core.bijoyConvert(keys)),
    [layout],
  )
  const typed = useMemo(() => convert(raw), [convert, raw])
  const target = words[wordIndex] ?? ''

  const stats = useMemo(() => {
    let correct = 0
    let total = 0
    history.forEach((entry, i) => {
      const expected = graphemes(words[i] ?? '')
      const actual = graphemes(entry.typed)
      total += Math.max(expected.length, actual.length)
      expected.forEach((letter, j) => {
        if (actual[j] === letter) correct++
      })
    })
    const elapsed = startedAt ? Math.max(1, (Date.now() - startedAt) / 1000) : 0
    const minutes = elapsed / 60
    return {
      wpm: minutes > 0 ? Math.round(correct / 5 / minutes) : 0,
      cpm: minutes > 0 ? Math.round(correct / minutes) : 0,
      accuracy: total ? Math.round((correct / total) * 100) : 100,
      correct,
    }
  }, [history, words, startedAt, timeLeft])

  const reset = useCallback(
    (nextPractice = practice, nextCustom = customText, nextDuration = duration) => {
      setWords(buildPassage(nextPractice, nextCustom))
      setWordIndex(0)
      setRaw('')
      setHistory([])
      setStartedAt(null)
      setTimeLeft(Number(nextDuration))
      setFinished(false)
      setShiftY(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    },
    [practice, customText, duration],
  )

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!startedAt || finished) return
    const timer = setInterval(() => {
      const left = Number(duration) - Math.floor((Date.now() - startedAt) / 1000)
      setTimeLeft(Math.max(0, left))
      if (left <= 0) setFinished(true)
    }, 250)
    return () => clearInterval(timer)
  }, [startedAt, finished, duration])

  useEffect(() => {
    const el = wordRefs.current[wordIndex]
    const passage = passageRef.current
    if (!el || !passage) return
    const lineHeight = parseFloat(getComputedStyle(passage).lineHeight)
    setShiftY(Math.max(0, el.offsetTop - lineHeight))
  }, [wordIndex, words])

  const playKey = useCallback(
    (wrong: boolean) => {
      if (!soundOn) return
      try {
        audioRef.current ??= new AudioContext()
        const ctx = audioRef.current
        const gain = ctx.createGain()
        gain.gain.value = (volume / 100) * 0.18
        gain.connect(ctx.destination)
        const osc = ctx.createOscillator()
        osc.type = 'triangle'
        osc.frequency.value = wrong ? 140 : 520 + Math.random() * 120
        osc.connect(gain)
        osc.start()
        osc.stop(ctx.currentTime + 0.05)
      } catch {
        /* audio unavailable */
      }
    },
    [soundOn, volume],
  )

  const commitWord = useCallback(() => {
    if (!raw) return
    const nextHistory = [...history, { raw, typed }]
    setHistory(nextHistory)
    setRaw('')
    if (wordIndex + 1 >= words.length) {
      setFinished(true)
    } else {
      setWordIndex(wordIndex + 1)
    }
  }, [raw, typed, history, wordIndex, words.length])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (finished) return
    if (event.key === ' ') {
      event.preventDefault()
      playKey(typed !== target)
      commitWord()
      return
    }
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (raw) {
        setRaw(raw.slice(0, -1))
      } else if (wordIndex > 0) {
        const previous = history[history.length - 1]
        setHistory(history.slice(0, -1))
        setWordIndex(wordIndex - 1)
        setRaw(previous?.raw ?? '')
      }
      playKey(false)
      return
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    if (!startedAt) setStartedAt(Date.now())
    setPressedKey(event.key.toLowerCase())
    setTimeout(() => setPressedKey(''), 120)
    const nextRaw = raw + event.key
    setRaw(nextRaw)
    const nextTyped = convert(nextRaw)
    playKey(!target.startsWith(nextTyped))
  }

  const renderWord = (word: string, index: number) => {
    const expected = graphemes(word)
    const actual =
      index < wordIndex ? graphemes(history[index]?.typed ?? '') : index === wordIndex ? graphemes(typed) : []
    const length = Math.max(expected.length, actual.length)
    return (
      <span
        key={index}
        ref={(el) => {
          wordRefs.current[index] = el
        }}
        className={`word${index === wordIndex ? ' current' : ''}`}
      >
        {Array.from({ length }, (_, j) => {
          const letter = actual[j] ?? expected[j]
          const state =
            actual[j] === undefined ? '' : actual[j] === expected[j] ? 'correct typed' : 'wrong'
          return (
            <span key={j}>
              {index === wordIndex && j === actual.length && <span className="caret" />}
              <span className={`letter ${state}`}>{letter}</span>
            </span>
          )
        })}
        {index === wordIndex && actual.length >= length && <span className="caret" />}
      </span>
    )
  }

  const keyLabel = (key: string) =>
    layout === 'bijoy' ? ((core.BIJOY as Record<string, string>)[key] ?? key) : core.avroConvert(key)

  return (
    <main className="page">
      <p className="eyebrow">Typing Speed Test</p>
      <h1>বাংলা টাইপিং টেস্ট</h1>
      <p className="subtitle">Avro phonetic ও Bijoy layout - দুটোতেই অনুশীলন করুন</p>

      <div className="settings">
        <ToggleGroup
          label="Layout"
          value={layout}
          onChange={(value) => {
            setLayout(value)
            reset()
          }}
          options={[
            { value: 'avro', label: 'Avro' },
            { value: 'bijoy', label: 'Bijoy' },
          ]}
        />
        <ToggleGroup
          label="Practice"
          value={practice}
          onChange={(value) => {
            setPractice(value)
            reset(value)
          }}
          options={[
            { value: 'words', label: 'শব্দ' },
            { value: 'sentences', label: 'বাক্য' },
            { value: 'conjunct', label: 'যুক্তাক্ষর' },
            { value: 'numbers', label: 'সংখ্যা' },
            { value: 'custom', label: 'নিজের লেখা' },
          ]}
        />
        <ToggleGroup
          label="সময়"
          value={duration}
          onChange={(value) => {
            setDuration(value)
            reset(practice, customText, value)
          }}
          options={[
            { value: '30', label: '৩০সে' },
            { value: '60', label: '৬০সে' },
            { value: '120', label: '১২০সে' },
          ]}
        />
        <ToggleGroup
          label="Key sound"
          value={soundOn ? 'on' : 'off'}
          onChange={(value) => setSoundOn(value === 'on')}
          options={[
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Off' },
          ]}
        />
        <Slider label="Volume" value={volume} onChange={setVolume} />
      </div>

      <div className="stats">
        <div className="stat time">
          <b>{timeLeft}</b>
          <span>সেকেন্ড বাকি</span>
        </div>
        <div className="stat">
          <b>{stats.wpm}</b>
          <span>শব্দ / মিনিট</span>
        </div>
        <div className="stat">
          <b>{stats.cpm}</b>
          <span>অক্ষর / মিনিট</span>
        </div>
        <div className="stat">
          <b>{stats.accuracy}%</b>
          <span>নির্ভুলতা</span>
        </div>
      </div>

      <Card className="typing-card">
        <span className="start-tab">{focused ? 'টাইপ করুন' : 'এখানে ক্লিক করে টাইপ করুন'}</span>
        <div onClick={() => inputRef.current?.focus()}>
          <div className="passage-viewport">
            <div
              ref={passageRef}
              className="passage"
              style={{ transform: `translateY(-${shiftY}px)` }}
            >
              {words.map(renderWord)}
            </div>
          </div>
          <div className="typed-preview">
            <span className="label">আপনি টাইপ করছেন · YOU TYPED</span>
            <span className="value">{typed || '…'}</span>
            {raw && (
              <span className="keys">
                keys: <b>{raw}</b>
              </span>
            )}
            <Badge>{layout === 'avro' ? 'Avro' : 'Bijoy'}</Badge>
          </div>
        </div>
        <input
          ref={inputRef}
          className="hidden-input"
          aria-label="Typing input"
          autoFocus
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </Card>

      <div className="actions">
        <Button onClick={() => reset()}>আবার শুরু</Button>
        <Button variant="outline" onClick={() => reset()}>
          নতুন লেখা
        </Button>
      </div>

      <div className="keyboard" aria-hidden="true">
        {KEY_ROWS.map((row) => (
          <div className="kb-row" key={row}>
            {row.split('').map((key) => (
              <div
                key={key}
                className={`key${pressedKey === key ? ' pressed' : ''}${key === 'f' || key === 'j' ? ' home' : ''}`}
              >
                <b>{keyLabel(key)}</b>
                <small>{key}</small>
              </div>
            ))}
          </div>
        ))}
        <div className="kb-row">
          <div className={`key wide${pressedKey === ' ' ? ' pressed' : ''}`}>
            <small>space</small>
          </div>
        </div>
      </div>

      {practice === 'custom' && (
        <Card className="custom-box">
          <div className="field">
            <span className="field-label">নিজের লেখা বসান</span>
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="এখানে বাংলা লেখা পেস্ট করুন…"
            />
          </div>
          <div className="actions">
            <Button onClick={() => reset('custom', customText)}>এই লেখা দিয়ে শুরু</Button>
          </div>
        </Card>
      )}

      {finished && (
        <div className="dialog-overlay" role="dialog" aria-modal="true" aria-label="Result">
          <Card className="dialog">
            <h2>আপনার ফলাফল</h2>
            <div className="big">{stats.wpm}</div>
            <p>শব্দ প্রতি মিনিট</p>
            <div className="row">
              <div>
                <b>{stats.cpm}</b>
                <span>অক্ষর/মিনিট</span>
              </div>
              <div>
                <b>{stats.accuracy}%</b>
                <span>নির্ভুলতা</span>
              </div>
              <div>
                <b>{history.length}</b>
                <span>শব্দ শেষ</span>
              </div>
            </div>
            <Button onClick={() => reset()}>আবার চেষ্টা করুন</Button>
          </Card>
        </div>
      )}
    </main>
  )
}
