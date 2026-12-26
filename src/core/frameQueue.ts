// Each link has one outstanding message and one replaceable pending state.
// IDs originate on the main thread. Gaps are legal when the previous link
// coalesced ticks. A pending readback follows the newest state at either link.
export function frameQueue(submit: (id: number, inspect: boolean) => void) {
  let latest = 0,
    active = 0,
    completed = 0,
    probe = false,
    stopped = false
  function pump() {
    if (stopped || active || completed === latest) return
    active = latest
    const inspect = probe
    probe = false
    submit(active, inspect)
  }
  return {
    request(inspect = false, id = latest + 1) {
      if (!stopped && id > latest) {
        latest = id
        probe ||= inspect
        pump()
      }
      return latest
    },
    complete(id: number) {
      if (stopped || !active || id !== active) return false
      completed = active
      active = 0
      pump()
      return true
    },
    close() {
      stopped = true
    },
  }
}

// Called once per submission, before releasing the frameQueue receipt.
// Let the CPU work on N+1 while the GPU executes N, but don't start N+2
// until N completes. Observe rejection immediately even if no frame follows.
export function gpuFrameLimit(ready: () => Promise<void>, fail: (error: unknown) => void) {
  let previous: Promise<void> | undefined
  return (enabled: boolean) => {
    const pending = previous
    previous = enabled ? ready().catch(fail) : undefined
    return pending
  }
}
