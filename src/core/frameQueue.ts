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

// At most one device receipt is outstanding. WebGPU completions cover all
// work up to their submission, even if a callback arrives after a timeout.
// Usually keep two frames in flight. A late notification may admit a third,
// but only real queue progress can release the receipt for that third frame.
const completionGraceMs = 22

export function gpuFrameLimit(ready: () => Promise<void>, fail: (error: unknown) => void) {
  let submitted = 0
  let completed = 0
  let waitingFor = 0
  let release: (() => void) | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function resume() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    release?.()
    release = undefined
  }
  function complete(id: number) {
    completed = Math.max(completed, id)
    if (release && completed >= waitingFor) resume()
  }

  return (enabled: boolean) => {
    const previous = submitted
    if (enabled) {
      const id = ++submitted
      ready().then(() => complete(id), error => {
        complete(id)
        fail(error)
      })
    }
    if (completed >= previous) return
    // A resize to single-band output must drain the entire previous batch.
    waitingFor = enabled ? completed + 1 : previous
    return new Promise<void>(resolve => {
      release = resolve
      if (enabled && waitingFor === previous) timer = setTimeout(resume, completionGraceMs)
    })
  }
}
