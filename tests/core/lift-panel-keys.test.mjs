import { test } from 'node:test'
import assert from 'node:assert/strict'
import { liftKeyAction } from '../../src/core/lift.ts'

test('liftKeyAction cycles enabled buttons with Tab, Shift+Tab, ArrowUp, ArrowDown, Home and End', () => {
  assert.deepEqual(liftKeyAction('Tab', false, 0, 4, 3), { type: 'focus', index: 1 })
  assert.deepEqual(liftKeyAction('Tab', true, 0, 4, 3), { type: 'focus', index: 3 })
  assert.deepEqual(liftKeyAction('ArrowDown', false, 2, 4, 3), { type: 'focus', index: 3 })
  assert.deepEqual(liftKeyAction('ArrowDown', false, 3, 4, 3), { type: 'focus', index: 0 })
  assert.deepEqual(liftKeyAction('ArrowUp', false, 0, 4, 3), { type: 'focus', index: 3 })
  assert.deepEqual(liftKeyAction('Home', false, 2, 4, 3), { type: 'focus', index: 0 })
  assert.deepEqual(liftKeyAction('End', false, 0, 4, 3), { type: 'focus', index: 3 })
  // Unfocused starting state moves cleanly to first (down) or last (up)
  assert.deepEqual(liftKeyAction('ArrowDown', false, -1, 3, 2), { type: 'focus', index: 0 })
  assert.deepEqual(liftKeyAction('ArrowUp', false, -1, 3, 2), { type: 'focus', index: 2 })
})

test('liftKeyAction maps Digit1-9 and Numpad1-9 to valid floor indices and ignores out-of-range keys', () => {
  assert.deepEqual(liftKeyAction('Digit1', false, 0, 3, 4), { type: 'pick', index: 0 })
  assert.deepEqual(liftKeyAction('Digit4', false, 0, 3, 4), { type: 'pick', index: 3 })
  assert.deepEqual(liftKeyAction('Numpad2', false, 0, 3, 4), { type: 'pick', index: 1 })
  assert.equal(liftKeyAction('Digit5', false, 0, 3, 4), undefined)
  assert.equal(liftKeyAction('Digit0', false, 0, 3, 4), undefined)
  assert.equal(liftKeyAction('KeyE', false, 0, 3, 4), undefined)
  assert.equal(liftKeyAction('ArrowDown', false, 0, 0, 0), undefined)
})
