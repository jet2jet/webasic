// @ts-check
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import TerserWebpackPlugin from 'terser-webpack-plugin';
import webpack from 'webpack';
const require = createRequire(import.meta.url);
const packageJson = require('../package.json');

/** @typedef {import('webpack').Configuration} WebpackConfiguration */

const THIS_DIR = fileURLToPath(new URL('.', import.meta.url));
const DIST_DIR = path.resolve(THIS_DIR, '../dist');

const LIBRARY_NAME = packageJson.name;
const LIBRARY_VERSION = packageJson.version;
const AUTHOR = packageJson.author;

const headerTextTemplate = fs.readFileSync(
  path.resolve(THIS_DIR, '../license-header.txt'),
  'utf8'
);
const preparedHeaderText = prependHeaderTextImpl(
  LIBRARY_NAME,
  AUTHOR,
  LIBRARY_VERSION
);

/**
 * @param {number|string} num numeric data
 * @param {number} length minimum length
 * @return {string} converted string
 */
function toNumberStringWithZero(num, length) {
  num = num.toString();
  length -= num.length;
  if (length > 0) {
    num = Array(length + 1).join('0') + num;
  }
  return num;
}

/**
 * @param {string} name
 * @param {string} author
 * @param {string} version
 */
function prependHeaderTextImpl(name, author, version) {
  const date = new Date();
  return headerTextTemplate
    .replace('[name]', name)
    .replace('[author]', author)
    .replace('[version]', version || '')
    .replace('[year4]', toNumberStringWithZero(date.getFullYear(), 4))
    .replace(
      '[date]',
      toNumberStringWithZero(date.getFullYear(), 4) +
        '-' +
        toNumberStringWithZero(date.getMonth() + 1, 2) +
        '-' +
        toNumberStringWithZero(date.getDate(), 2)
    );
}

/** @satisfies {WebpackConfiguration} */
const config = {
  devtool: 'source-map',
  entry: {
    webasic: './src/index.mts',
  },
  module: {
    rules: [
      {
        loader: 'ts-loader',
        test: /\.mtsx?$/i,
      },
    ],
  },
  optimization: {
    concatenateModules: true,
    minimizer: [new TerserWebpackPlugin({ extractComments: false })],
  },
  output: {
    path: DIST_DIR,
    library: { name: 'Main', type: 'var' },
  },
  plugins: [
    new webpack.BannerPlugin({
      banner: preparedHeaderText,
      raw: true,
    }),
  ],
  resolve: {
    extensions: ['.mts', '.mjs'],
    extensionAlias: { '.mjs': ['.mts', '.mjs'] },
  },
  target: ['web', 'es5'],
};

/**
 * @param {Record<string, boolean>} env
 * @returns {WebpackConfiguration}
 */
function webpackConfig(env) {
  const isMinified = !!(env && env.minified);
  const suffix = isMinified ? '.min' : '';
  return {
    ...config,
    mode: isMinified ? 'production' : 'development',
    output: {
      ...config.output,
      filename: `[name]${suffix}.js`,
    },
  };
}
export default webpackConfig;
