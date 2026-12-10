/**
 * Device Detection & Session Intelligence Service
 * Parses user-agent strings and generates device fingerprints
 */
import { UAParser } from 'ua-parser-js'
import crypto from 'crypto'

export interface DeviceInfo {
    deviceName: string     // e.g., "Chrome on macOS 12.1"
    deviceId: string       // hash of UA + IP for consistency
    browser: string
    browserVersion: string
    os: string
    osVersion: string
    deviceType: string     // 'desktop' | 'mobile' | 'tablet' | 'bot' | 'unknown'
}

/**
 * Parse user-agent string and extract device information
 */
export const parseDevice = (userAgent: string, ip: string): DeviceInfo => {
    const parser = new UAParser(userAgent)
    const browser = parser.getBrowser()
    const os = parser.getOS()
    const device = parser.getDevice()

    const browserName = browser.name || 'Unknown Browser'
    const browserVersion = browser.version ? browser.version.split('.')[0] : ''
    const osName = os.name || 'Unknown OS'
    const osVersion = os.version || ''

    // Build human-readable device name
    let deviceName = browserName
    if (browserVersion) deviceName += ` ${browserVersion}`
    deviceName += ` on ${osName}`
    if (osVersion) deviceName += ` ${osVersion}`

    // Determine device type
    let deviceType = 'desktop'
    if (device.type === 'mobile') deviceType = 'mobile'
    else if (device.type === 'tablet') deviceType = 'tablet'
    else if (/bot|crawl|spider/i.test(userAgent)) deviceType = 'bot'

    // Generate a stable device ID from user-agent + IP
    const deviceId = crypto
        .createHash('sha256')
        .update(`${userAgent}:${ip}`)
        .digest('hex')
        .substring(0, 16)

    return {
        deviceName,
        deviceId,
        browser: browserName,
        browserVersion: browserVersion,
        os: osName,
        osVersion,
        deviceType
    }
}

/**
 * Extract client IP from request, considering proxies
 */
export const getClientIp = (req: any): string => {
    const forwarded = req.headers['x-forwarded-for']
    if (forwarded) {
        const ip = typeof forwarded === 'string' ? forwarded : (forwarded[0] || '')
        return ip.split(',')[0].trim() || '0.0.0.0'
    }
    return req.ip || req.socket?.remoteAddress || '0.0.0.0'
}
