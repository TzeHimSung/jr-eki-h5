import type { DeviceHooks } from '../../core/runtime/device.ts'

export const shinjukuDeviceHooks: DeviceHooks = {
  async buildScene() {
    return () => null
  },
}
