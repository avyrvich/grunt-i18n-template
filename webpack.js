'use strict';

/**
 * Webpack integration:
 *   const { I18nTemplatePlugin, loader } = require('grunt-i18n-template/webpack');
 */
module.exports = {
	I18nTemplatePlugin: require('./webpack/plugin'),
	loader: require.resolve('./webpack/loader'),
};
