import { createDevice } from './device.ts'
import type { DeviceBoot } from './messages.ts'

const visit = new AbortController()
self.onmessage = ({ data }: MessageEvent<DeviceBoot | 'close'>) => {
  if (data === 'close') {
    visit.abort()
    return
  }
  createDevice(data, visit.signal, (message, transfer) => self.postMessage(message, { transfer })).catch(
    (error) => self.postMessage({ kind: 'error', error: String(error) }),
  )
}
