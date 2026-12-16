// Let Metro read packages/shared, which sits outside this app's folder.
// The `@shared/...` import alias itself comes from "paths" in tsconfig.json.
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.watchFolders = [path.resolve(__dirname, '../../packages/shared')]

module.exports = config
