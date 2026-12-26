import { chromium } from 'playwright'

export const launchChromium = (options = {}) =>
  chromium.launch(
    process.env.KERVALENT_CHROME_PATH
      ? { ...options, executablePath: process.env.KERVALENT_CHROME_PATH }
      : options,
  )
