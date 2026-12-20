import type { DeviceHooks } from '../../core/runtime/device.ts'

export const tokyoDeviceHooks: DeviceHooks = {
  async buildScene() {
    return () => null
  },
}
