module.exports = ({ config }) => {
  const iosBundleId = process.env.HARU_IOS_BUNDLE_ID
  const androidPackage = process.env.HARU_ANDROID_PACKAGE

  if (process.env.EAS_BUILD_PLATFORM === 'ios' && !iosBundleId) {
    throw new Error('Set HARU_IOS_BUNDLE_ID for the selected EAS environment.')
  }
  if (process.env.EAS_BUILD_PLATFORM === 'android' && !androidPackage) {
    throw new Error('Set HARU_ANDROID_PACKAGE for the selected EAS environment.')
  }

  return {
    ...config,
    ios: { ...config.ios, ...(iosBundleId && { bundleIdentifier: iosBundleId }) },
    android: { ...config.android, ...(androidPackage && { package: androidPackage }) },
  }
}
