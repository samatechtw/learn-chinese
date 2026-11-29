import { store } from '@frontend/store'
import { playChineseTts } from './tts'

const hasText = (text: string | string[]) =>
  (Array.isArray(text) ? text : [text]).some((t) => t.trim())

// Automatic playback: respects the user's audio toggle (store.misc.playAudio).
export const sayChineseText = async (text: string | string[]) => {
  if (!store.misc.playAudio.value || !hasText(text)) {
    return
  }
  try {
    await playChineseTts(text)
  } catch (e) {
    console.warn('Chinese TTS failed', e)
  }
}

// Explicit playback from a 🔊 button: always plays.
export const playChineseAudio = async (text: string | string[]) => {
  if (!hasText(text)) {
    return
  }
  try {
    await playChineseTts(text)
  } catch (e) {
    console.warn('Chinese TTS failed', e)
  }
}
