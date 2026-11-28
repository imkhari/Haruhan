const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@haru/content') {
    const preview = context.dev && process.env.NODE_ENV === 'development' && !context.customResolverOptions?.exporting
    const catalog = preview ? 'preview' : 'published'
    moduleName = path.resolve(__dirname, '../../packages/content/generated', catalog, 'native.ts')
  }
  return context.resolveRequest(context, moduleName, platform)
}

module.exports = config
