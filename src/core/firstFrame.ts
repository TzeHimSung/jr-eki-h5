// A submitted WebGL frame may still be behind several warm views and hundreds
// of uploads. Drain that backlog before opening input, once per visit. Keep
// the device event loop available for cancellation while the GPU runs.
export async function firstFrameReady(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  if (gl.isContextLost()) throw Error('WebGL context lost before the first frame')
  if (!('fenceSync' in gl)) return
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!sync) return
  try {
    gl.flush()
    while (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) {
      await new Promise<void>((resolve) => setTimeout(resolve, 4))
      signal.throwIfAborted()
      if (gl.isContextLost()) throw Error('WebGL context lost before the first frame')
    }
    if (gl.isContextLost()) throw Error('WebGL context lost before the first frame')
  } finally {
    gl.deleteSync(sync)
  }
}
