// Only consume a snapshot when the previous one has returned its buffers.
// Simulation keeps running under GPU pressure. A resize, pause or late input
// replaces the pending work, never a FIFO of increasingly old camera poses.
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
    request(inspect = false) {
      if (!stopped) {
        latest++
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
