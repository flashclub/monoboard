#!/usr/bin/env node

import { pathToFileURL } from 'node:url'

const CUSTOM_KEY_PATTERN = /^[A-Za-z0-9_.-]+$/

export function buildCheckoutUrl(baseUrl, customData) {
  const url = new URL(baseUrl)

  if (url.protocol !== 'https:') {
    throw new Error('Checkout URL must use HTTPS')
  }

  if (!/^\/checkout\/buy\/[^/]+\/?$/.test(url.pathname)) {
    throw new Error('Use an original shareable /checkout/buy/ URL, not a cart or signed custom checkout URL')
  }

  for (const [key, rawValue] of Object.entries(customData)) {
    if (!CUSTOM_KEY_PATTERN.test(key)) {
      throw new Error(`Invalid custom key: ${key}`)
    }

    const value = String(rawValue)
    if (value.length === 0) {
      throw new Error(`Custom value cannot be empty: ${key}`)
    }

    url.searchParams.set(`checkout[custom][${key}]`, value)
  }

  return url.toString()
}

function parseCustomPair(pair) {
  const separator = pair.indexOf('=')
  if (separator <= 0) {
    throw new Error(`Expected key=value after --custom, received: ${pair}`)
  }

  return [pair.slice(0, separator), pair.slice(separator + 1)]
}

function parseArgs(args) {
  const [baseUrl, ...rest] = args
  if (!baseUrl) {
    throw new Error('Usage: build-checkout-url.mjs <checkout-url> --custom key=value [--custom key=value]')
  }

  const customData = {}
  for (let index = 0; index < rest.length; index += 2) {
    if (rest[index] !== '--custom' || !rest[index + 1]) {
      throw new Error('Each custom value must use: --custom key=value')
    }

    const [key, value] = parseCustomPair(rest[index + 1])
    if (Object.hasOwn(customData, key)) {
      throw new Error(`Duplicate custom key: ${key}`)
    }
    customData[key] = value
  }

  if (Object.keys(customData).length === 0) {
    throw new Error('Provide at least one --custom key=value pair')
  }

  return { baseUrl, customData }
}

function main() {
  try {
    const { baseUrl, customData } = parseArgs(process.argv.slice(2))
    process.stdout.write(`${buildCheckoutUrl(baseUrl, customData)}\n`)
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}

