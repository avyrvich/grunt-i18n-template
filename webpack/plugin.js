/**
 * Webpack plugin: runs the keys and messages runners (update of keys.xlsx,
 * messages_<locale>.xlsx, empty_messages.log and optional json files) before
 * each compilation. Template translation itself is done by the loader.
 *
 *   new I18nTemplatePlugin({
 *     templates: 'source/templates',  // folder scanned for [[keys]]
 *     test: /\.hbs$/,                 // which files in it are templates
 *     messagesPath: 'lang/',
 *     locales: ['en', 'de', 'fr'],
 *     defaultLocale: 'en',
 *   })
 *
 * All grunt task options are supported. Set `skipTemplateRunner: false` and
 * `dest` to also write the translated templates to disk like the grunt task does.
 *
 * In a multi-compiler setup (one config per locale) add the plugin to one config only.
 */
'use strict';

var path = require('path'),
	core = require('../lib');

var PLUGIN_NAME = 'I18nTemplatePlugin';

function I18nTemplatePlugin(options) {
	this.options = Object.assign({
		test: undefined,
		dest: undefined,
		// in watch mode, re-run only when a template file changed
		runOnWatch: true,
	}, options, {
		// the loader replaces the template runner by default
		skipTemplateRunner: options && options.skipTemplateRunner === false ? false : true,
	});
	if (!this.options.templates) {
		throw new Error(PLUGIN_NAME + ': options.templates (templates folder) is required');
	}
	if (!this.options.skipTemplateRunner && !this.options.dest) {
		throw new Error(PLUGIN_NAME + ': options.dest is required when skipTemplateRunner is false');
	}
	this.firstRun = true;
}

I18nTemplatePlugin.prototype.run = function(context) {
	var opts = this.options;
	var templatesDir = path.resolve(context, opts.templates);
	var cwd = process.cwd();
	// runners work with the same (relative) paths grunt would pass
	var rel = function(p) { return p && path.relative(cwd, path.resolve(context, p)); };

	var files = [{
		src: core.listFiles(templatesDir, opts.test).map(rel),
		dest: rel(opts.dest),
	}];
	core.run(Object.assign({}, opts, {
		messagesPath: rel(opts.messagesPath),
		jsonPath: opts.jsonPath && rel(opts.jsonPath),
		basePath: rel(opts.basePath || opts.templates),
	}), files);
	return templatesDir;
};

I18nTemplatePlugin.prototype.apply = function(compiler) {
	var self = this;
	var context = compiler.context;

	compiler.hooks.beforeRun.tap(PLUGIN_NAME, function() {
		self.run(context);
	});

	compiler.hooks.watchRun.tap(PLUGIN_NAME, function(comp) {
		if (self.firstRun) {
			self.firstRun = false;
			self.run(context);
			return;
		}
		if (!self.options.runOnWatch) {
			return;
		}
		var templatesDir = path.resolve(context, self.options.templates) + path.sep;
		var changed = Array.from(comp.modifiedFiles || []).concat(Array.from(comp.removedFiles || []));
		var touched = changed.some(function(f) {
			return f.indexOf(templatesDir) === 0 && (!self.options.test || self.options.test.test(f));
		});
		if (touched) {
			self.run(context);
		}
	});
};

module.exports = I18nTemplatePlugin;
