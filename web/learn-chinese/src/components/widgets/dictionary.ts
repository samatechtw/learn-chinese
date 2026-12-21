import { provide, ref, type InjectionKey } from 'vue'
import type MoeDictionaryModal from '../vocab/MoeDictionaryModal.vue'

export const DictionaryKey: InjectionKey<(word: string) => void> = Symbol('dictionary')

export function provideDictionary() {
  const modal = ref<InstanceType<typeof MoeDictionaryModal> | null>(null)
  provide(DictionaryKey, (word) => modal.value?.open(word))
  return modal
}
