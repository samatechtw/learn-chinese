import { apiGetChineseTts } from '@learn-chinese/api/tts'

const ttsCache = new Map<string, string>()

// A cache hit is a URL; a miss is inline audio, which the API sends as a data URL
// except for MP3 (the Azure fallback), which arrives as bare base64.
const toPlayable = (payload: string): string =>
  /^(https?:|data:|blob:)/.test(payload) ? payload : `data:audio/mpeg;base64,${payload}`

const toAudioUrl = async (query: string): Promise<string> => {
  const trimmed = query.trim()
  if (!trimmed) {
    throw new Error('TTS query is empty')
  }

  const cached = ttsCache.get(trimmed)
  if (cached) {
    return cached
  }

  const response = await apiGetChineseTts(trimmed)
  const payload = response.url ?? response.audio_base64 ?? null

  if (!payload) {
    throw new Error('No audio payload returned from TTS')
  }
  const audioUrl = toPlayable(payload)

  ttsCache.set(trimmed, audioUrl)
  return audioUrl
}

// Only one clip plays at a time: starting playback stops whatever is playing.
let active: { audio: HTMLAudioElement; finish: () => void } | null = null
let generation = 0

const stopActive = () => {
  active?.audio.pause()
  active?.finish()
  active = null
}

const playUrl = (audioUrl: string): Promise<void> =>
  new Promise<void>((resolve, reject) => {
    const audio = new Audio(audioUrl)
    audio.preload = 'auto'
    const settle = (error?: Error) => {
      if (active?.audio === audio) {
        active = null
      }
      if (error) {
        reject(error)
      } else {
        resolve()
      }
    }
    active = { audio, finish: () => settle() }
    audio.onended = () => settle()
    audio.onerror = () => settle(new Error('Chinese TTS audio playback failed'))
    audio.play().catch(settle)
  })

// Plays one text, or several in sequence (e.g. pre-warmed fragments of a sentence).
// Resolves early if another playback starts.
export const playChineseTts = async (query: string | string[]): Promise<void> => {
  const run = ++generation
  stopActive()
  const queries = (Array.isArray(query) ? query : [query]).filter((q) => q.trim())
  const urls = await Promise.all(queries.map(toAudioUrl))
  for (const url of urls) {
    if (run !== generation) {
      return
    }
    await playUrl(url)
  }
}
