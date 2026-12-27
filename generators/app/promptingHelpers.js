// ports that web browsers refuse to open. see https://fetch.spec.whatwg.org/#port-blocking
const portsBrowsersBlock = [1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95, 101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161, 179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556, 563, 587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080]

const helper = {
  validatePortNumber: (input) => {
    input = String(input) // randomPort passes a number
    if (!/^(?:6553[0-5]|655[0-2][0-9]|65[0-4][0-9]{2}|6[0-4][0-9]{3}|[1-5][0-9]{4}|[1-9][0-9]{1,3}|[1-9])$/.test(input)) return 'Invalid port, input a port between 1 and 65535'
    // 5000 is used by macOS monterey. 8888 is frequently reserved by other software
    if (input === '8888' || input === '5000') return 'Invalid port: 8888 and 5000 are not allowed'
    if (portsBrowsersBlock.includes(Number(input))) return `Invalid port: web browsers refuse to open port ${input}`
    return true
  },

  // picks a port above the well known ones, and below the ones that operating systems use for outbound connections, which start at 32768
  randomPort: (httpsPort) => {
    const lowest = 2000
    const highest = 32767
    let port
    do port = Math.round(Math.random() * (highest - lowest) + lowest)
    while (helper.validatePortNumber(port) !== true || port === httpsPort)
    return port
  },

  // npm package names are lowercase, url-safe, at most 214 characters, and cannot start with a dot, an underscore, or a dash
  sanitizePackageName: (appName) => {
    const name = String(appName)
      .normalize('NFD') // splits letters from their accents, so that only the accents are dropped
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-._]/g, '')
      .replace(/^[-._]+/, '')
      .slice(0, 214)
    return name || 'roosevelt-app' // for a name with no characters that npm allows
  }
}

module.exports = helper
