import { nextTick, onUnmounted, ref, type ComputedRef } from 'vue'

// Translate equal-height rows during the preview. Only commit the new order on drop.
export function useListDrag<T>(items: ComputedRef<T[]>, commit: (order: T[]) => void) {
  const rows = ref<HTMLElement>()
  const from = ref(-1)
  const to = ref(-1)
  let dragged: HTMLElement | undefined
  let origin = 0
  let height = 0
  function reorder(source: number, target: number) {
    const order = [...items.value]
    order.splice(target, 0, ...order.splice(source, 1))
    commit(order)
  }

  let frame = 0
  let y = 0
  let pointer: number | undefined

  function update() {
    const list = rows.value!
    const rect = list.getBoundingClientRect()
    const top = Math.max(0, rect.top)
    const bottom = Math.min(window.innerHeight, rect.bottom)
    const speed = y < top + 20 ? -1 : y > bottom - 20 ? 1 : 0
    if (speed) list.scrollTop += speed * 8
    const delta = y - rect.top + list.scrollTop - origin
    const last = items.value.length - 1
    const offset = Math.max(
      -from.value * height,
      Math.min((last - from.value) * height, delta),
    )
    dragged!.style.transform = `translateY(${offset}px)`
    to.value = from.value + Math.round(offset / height)
    if (speed) frame = requestAnimationFrame(update)
  }

  function start(event: PointerEvent, index: number) {
    if (!event.isPrimary || event.button !== 0 || items.value.length < 2) return
    pointer = event.pointerId
    const list = rows.value!
    list.setPointerCapture(pointer)
    origin = event.clientY - list.getBoundingClientRect().top + list.scrollTop
    dragged = list.children[index] as HTMLElement
    height = dragged.getBoundingClientRect().height
    from.value = to.value = index
    window.addEventListener('keydown', escape)
  }
  function move(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    y = event.clientY
    cancelAnimationFrame(frame)
    update()
  }
  function drop(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    if (from.value !== to.value) reorder(from.value, to.value)
    cancel()
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') cancel()
  }
  function cancel() {
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', escape)
    if (pointer !== undefined && rows.value?.hasPointerCapture(pointer)) {
      rows.value.releasePointerCapture(pointer)
    }
    if (dragged) dragged.style.transform = ''
    dragged = undefined
    pointer = undefined
    from.value = to.value = -1
  }
  function step(index: number, delta: number) {
    const target = index + delta
    if (pointer !== undefined || target < 0 || target >= items.value.length) return
    reorder(index, target)
    nextTick(() =>
      rows.value?.querySelector<HTMLElement>(`[data-index="${target}"] button`)?.focus(),
    )
  }
  onUnmounted(cancel)
  return { rows, from, to, start, move, drop, cancel, step }
}
