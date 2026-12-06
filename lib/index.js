/**
 * Grunt independent entry point. Runs the same keys/messages/template runners
 * used by the grunt task, but with a tiny fs based replacement of the `grunt`
 * object, so it can be used from webpack (or any node script).
 */
'use strict';

var fs = require('fs'),
	path = require('path'),
	commons = require('../tasks/commons'),
	keysRunner = require('../tasks/keys_runner'),
	messagesRunner = require('../tasks/messages_runner'),
	templateRunner = require('../tasks/template_runner');

var DEFAULTS = {
	locales: ['en'],
	defaultLocale: 'en',
	messagesFilePrefix: 'messages_',
	forceRefresh: false,
	skipKeyRunner: false,
	skipMessagesRunner: false,
	skipTemplateRunner: false,
	basePath: undefined,
	jsonPath: undefined,
	removeEmptyKeys: true,
	silent: false,
};

/**
 * Minimal implementation of the grunt API used by the runners
 */
function createIO(options) {
	var log = options.silent ? function() {} : function(msg) { console.log('[i18n-template] ' + msg); };
	return {
		file: {
			exists: function(p) { return fs.existsSync(p); },
			read: function(p) { return fs.readFileSync(p, 'utf8'); },
			write: function(p, content) {
				fs.mkdirSync(path.dirname(p), {recursive: true});
				fs.writeFileSync(p, content);
			},
			delete: function(p) { fs.rmSync(p, {force: true, recursive: true}); },
			mkdir: function(p) { fs.mkdirSync(p, {recursive: true}); },
		},
		log: {
			writeln: log,
			warn: function(msg) { console.warn('[i18n-template] ' + msg); },
		},
	};
}

/**
 * Recursively list files in a folder, sorted by full path like grunt's glob
 * expansion (the order matters for the file references in keys.xlsx)
 * @param  {string} dir  Folder to scan
 * @param  {RegExp} test Files to include
 * @return {string[]}
 */
function listFiles(dir, test) {
	var result = [];
	(function walk(d) {
		fs.readdirSync(d, {withFileTypes: true}).forEach(function(entry) {
			var p = path.join(d, entry.name);
			if (entry.isDirectory()) {
				walk(p);
			} else if (!test || test.test(p)) {
				result.push(p);
			}
		});
	})(dir);
	return result.sort(function(a, b) {
		// same comparison as node-glob's alphasort
		return a.split(path.sep).join('/').localeCompare(b.split(path.sep).join('/'), 'en');
	});
}

function normalizeOptions(options) {
	var opts = Object.assign({}, DEFAULTS, options);
	if (!opts.messagesPath) {
		throw new Error('i18n-template: options.messagesPath is required');
	}
	return opts;
}

/**
 * Run the runners
 * @param {object} options Same options as the grunt task, plus `silent`
 * @param {Array}  files   [{src: [template files], dest: 'output folder'}]
 */
function run(options, files) {
	var opts = normalizeOptions(options);
	var io = createIO(opts);
	if (!opts.skipKeyRunner) {
		keysRunner.run(io, opts, files);
	}
	if (!opts.skipMessagesRunner) {
		messagesRunner.run(io, opts, files);
	}
	if (!opts.skipTemplateRunner) {
		templateRunner.run(io, opts, files);
	}
}

module.exports = {
	DEFAULTS: DEFAULTS,
	run: run,
	listFiles: listFiles,
	normalizeOptions: normalizeOptions,
	createIO: createIO,
	translate: commons.translate,
	loadMessages: function(filepath, options) {
		return commons.loadMessages(createIO(options || {silent: true}), filepath);
	},
	messagesFilename: commons.messagesFilename,
};
