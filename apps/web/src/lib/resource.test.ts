import { describe, expect, it, vi } from 'vitest'

import { createResource, FAILED } from './resource'

describe('createResource', () => {
  it('gives the same promise for a key, loading once', async () => {
    const load = vi.fn(async (key: string) => key.toUpperCase())
    const resource = createResource(load)
    expect(resource.read('a')).toBe(resource.read('a'))
    await expect(resource.read('a')).resolves.toBe('A')
    expect(load).toHaveBeenCalledOnce()
  })

  it('shares what a preload started', async () => {
    const load = vi.fn(async () => 1)
    const resource = createResource(load)
    const early = resource.preload('x')
    expect(resource.read('x')).toBe(early)
    expect(load).toHaveBeenCalledOnce()
  })

  it('marks a settled promise, so use() reads it without suspending', async () => {
    const resource = createResource(async () => 'note')
    const pending = resource.read('a') as Promise<string> & { status?: string; value?: string }
    expect(pending.status).toBe('pending')
    await pending
    expect(pending).toMatchObject({ status: 'fulfilled', value: 'note' })
  })

  it('keeps a failure, so a render reads the same settled promise, until a retry', async () => {
    const load = vi.fn<(key: string) => Promise<number>>()
    load.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(2)
    const resource = createResource(load)
    const failed = resource.read('k')
    await expect(failed).resolves.toBe(FAILED)
    // use() re-renders after a promise settles: it must get that one back
    expect(resource.read('k')).toBe(failed)
    expect(load).toHaveBeenCalledOnce()
    await expect(resource.retry('k')).resolves.toBe(2)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('loads a failure again when it is preloaded (a later visit)', async () => {
    const load = vi.fn<(key: string) => Promise<number>>()
    load.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(3)
    const resource = createResource(load)
    await resource.read('k')
    await expect(resource.preload('k')).resolves.toBe(3)
  })

  it('keeps a value: a retry of a loaded key loads nothing', async () => {
    const load = vi.fn(async () => 1)
    const resource = createResource(load)
    await resource.read('k')
    await resource.retry('k')
    expect(load).toHaveBeenCalledOnce()
  })

  it('tells the views of a key when its failure is loaded again, and only then', async () => {
    const load = vi.fn<(key: string) => Promise<number>>()
    load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(3)
    const resource = createResource(load)
    const onChange = vi.fn()
    const stop = resource.subscribe('k', onChange)
    const other = vi.fn()
    resource.subscribe('j', other)
    await resource.read('k')
    await resource.preload('k')
    expect(onChange).toHaveBeenCalledOnce()
    // a value isn't replaced, so nobody is told
    await resource.retry('k')
    expect(onChange).toHaveBeenCalledOnce()
    expect(other).not.toHaveBeenCalled()
    stop()
  })
})
