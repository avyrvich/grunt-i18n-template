/**
 * Webpack loader: replaces [[keys]] in a template by the messages of the
 * given locale (same rules as the grunt template runner).
 *
 *   { loader: 'grunt-i18n-template/webpack/loader', options: {
 *       locale: 'de', messagesPath: 'lang/', defaultLocale: 'en' } }
 *
 * Chain it *after* (i.e. listed below) the loader that compiles the template,
 * so translation happens on the raw source.
 */
'use strict';

var fs = require('fs'),
	path = require('path'),
	core = require('../lib');

// messages file => {mtime, msgs}
var cache = {};

function getMessages(filepath) {
	var stat;
	try {
		stat = fs.statSync(filepath);
	} catch (e) {
		return undefined;
	}
	var entry = cache[filepath];
	if (!entry || entry.mtime !== stat.mtimeMs) {
		entry = cache[filepath] = {mtime: stat.mtimeMs, msgs: core.loadMessages(filepath)};
	}
	return entry.msgs;
}

module.exports = function i18nTemplateLoader(source) {
	var options = core.normalizeOptions(this.getOptions ? this.getOptions() : {});
	var locale = options.locale || options.defaultLocale;
	var msgs;

	var messagesFile = core.messagesFilename(options, locale);
	if (messagesFile) {
		messagesFile = path.resolve(this.rootContext || process.cwd(), messagesFile);
		// rebuild templates when the translations change (also when the file is created later)
		this.addDependency(messagesFile);
		msgs = getMessages(messagesFile);
	}

	return core.translate(source, msgs);
};
