import { createRequire } from 'node:module'

type Beyond = {
  createBot: typeof import('mineflayer').createBot
  install: () => {
    mineflayer: string
    oldestSupportedVersion: string
    latestSupportedVersion: string
    testedVersions: string[]
  }
}

const requireHere = createRequire(import.meta.url)
const beyondEntry = requireHere.resolve('@whale-craft/mineflayer-beyond')
const beyond: Beyond = requireHere(beyondEntry)

// Resolve the exact Mineflayer instance that Beyond patches, including under pnpm.
const requireBeyond = createRequire(beyondEntry)
export const requireFromMineflayer = createRequire(requireBeyond.resolve('mineflayer'))

export const { install: installBeyond, createBot: createBeyondBot } = beyond
