'use strict';

var path = require('path');
var fs = require ('fs');
var xlsx = require('node-xlsx');



/**
 * Load the messages from a csv file
 * @param  {[type]}   grunt    [description]
 * @param  {[type]}   filepath [description]
 * @param  {Function} callback [description]
 * @return {[type]}            [description]
 */
exports.loadMessages = function(grunt, filepath) {
	var items = {};
	if (!grunt.file.exists(filepath)) {
		// if file doesn't exists, return an empty list
		return items;
	}
	grunt.log.writeln("Load messages from " + filepath);
	var data = xlsx.parse(filepath); // parses a file
	data[0].data.forEach(function(item) {
		var key = item[0];
		if (key !== '') {
			items[item[0]] = item[1];
		}
	});
	return items;
};

/**
 * Save the messages in a csv file
 * @param  {[type]}   grunt    [description]
 * @param  {[type]}   filepath [description]
 * @param  {[type]}   messages [description]
 */
exports.saveMessages = function (grunt, filepath, messages) {
	// create array to be exported to csv
	var data = [];
	for (var key in messages) {
		var msg = messages[key];
		data.push([key, msg]);
	}
	var buffer = xlsx.build([{
		name: "mySheetName",
		data: data
	}]);
	fs.writeFileSync(filepath, buffer, 'binary');
};

/**
 * Return the name of the messages file
 * @param  {[type]} options User options in the Gruntfile.js
 * @param  {[type]} locale  [description]
 * @return {[type]}         [description]
 */
exports.messagesFilename = function(options, locale) {
	// if it's the default locale, so there is no file
	if (locale === options.defaultLocale) {
		return;
	}
	return path.join(options.messagesPath, options.messagesFilePrefix + locale + '.xlsx');
};

/**
 * Replace all occurence of a given substring by a new substring
 * @param  {[type]} data     [description]
 * @param  {[type]} token    [description]
 * @param  {[type]} newtoken [description]
 * @return {[type]}          [description]
 */
exports.replaceAll = function(data, token, newtoken) {
	return data.toString().split(token).join(newtoken);
};

/**
 * Matches a translation key in a template. Supports optional parameters:
 *   [[Force password change after {0} days||<a>90</a>]]
 * Everything after the first '||' is a list of '||'-separated parameters
 * substituted into {0}, {1}... of the translated message. Parameters may span
 * multiple lines, the key itself may not.
 */
exports.KEY_REGEX = /\[\[(.+?)(\|\|[\s\S]*?)?\]\]/g;

/**
 * Parse a match of KEY_REGEX into the message key and its parameters
 * @param  {string} key    The key part (1st group)
 * @param  {string} params The parameters part (2nd group), may be empty
 * @return {object}        {key, params}
 */
exports.parseKey = function(key, params) {
	if (!params) {
		return {key: key, params: []};
	}
	return {
		key: key.trim(),
		params: params.split('||').slice(1).map(function(p) {
			return p.trim();
		})
	};
};

/**
 * Replace {0}, {1}... placeholders in the message with the given parameters
 * @param  {string} msg    The translated message
 * @param  {array}  params List of parameters
 * @return {string}
 */
exports.applyParams = function(msg, params) {
	if (!params.length) {
		return msg;
	}
	return msg.replace(/\{(\d+)\}/g, function(placeholder, index) {
		return index < params.length ? params[index] : placeholder;
	});
};

/**
 * Replace all [[keys]] in a template by their translated messages.
 * Falls back to the key itself when there is no (or an empty) translation.
 * @param  {string} template Template content
 * @param  {object} msgs     Messages of the target locale (may be undefined)
 * @return {string}
 */
exports.translate = function(template, msgs) {
	return template.replace(exports.KEY_REGEX, function(match, rawkey, rawparams) {
		var parsed = exports.parseKey(rawkey, rawparams);
		var msg;
		if (msgs) {
			msg = msgs[parsed.key];
		}
		if ((msg === undefined) || (msg === '')) {
			msg = parsed.key;
		}
		return exports.applyParams(msg, parsed.params);
	});
};
