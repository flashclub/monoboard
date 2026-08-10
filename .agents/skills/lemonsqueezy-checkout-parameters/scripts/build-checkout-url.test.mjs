import assert from 'node:assert/strict'
import test from 'node:test'

import { buildCheckoutUrl } from './build-checkout-url.mjs'

test('adds multiple custom fields using the official query shape', () => {
  const result = buildCheckoutUrl(
    'https://demo.lemonsqueezy.com/checkout/buy/variant-123',
    { user_id: 'user_123', campaign_id: 'launch_2026' },
  )
  const url = new URL(result)

  assert.equal(url.searchParams.get('checkout[custom][user_id]'), 'user_123')
  assert.equal(url.searchParams.get('checkout[custom][campaign_id]'), 'launch_2026')
})

test('preserves existing parameters and safely encodes special characters', () => {
  const result = buildCheckoutUrl(
    'https://pay.example.com/checkout/buy/variant-123?embed=1&logo=0#pricing',
    { account_id: '团队 A&B / annual=pro #1' },
  )
  const url = new URL(result)

  assert.equal(url.searchParams.get('embed'), '1')
  assert.equal(url.searchParams.get('logo'), '0')
  assert.equal(url.searchParams.get('checkout[custom][account_id]'), '团队 A&B / annual=pro #1')
  assert.equal(url.hash, '#pricing')
})

test('rejects single-use cart URLs', () => {
  assert.throws(
    () => buildCheckoutUrl('https://demo.lemonsqueezy.com/checkout/?cart=abc', { user_id: '123' }),
    /original shareable/,
  )
})

test('rejects signed API-created checkout URLs', () => {
  assert.throws(
    () => buildCheckoutUrl('https://demo.lemonsqueezy.com/checkout/custom/abc?signature=123', { user_id: '123' }),
    /original shareable/,
  )
})

test('rejects unsafe nested custom keys', () => {
  assert.throws(
    () => buildCheckoutUrl('https://demo.lemonsqueezy.com/checkout/buy/variant-123', { 'user][role': 'admin' }),
    /Invalid custom key/,
  )
})
