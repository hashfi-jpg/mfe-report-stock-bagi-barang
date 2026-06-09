const fs = require('fs');
const path = require('path');
const HtmlWebPackPlugin = require('html-webpack-plugin');
const ModuleFederationPlugin = require('webpack/lib/container/ModuleFederationPlugin');
const Dotenv = require('dotenv-webpack');
const InjectVersionPlugin = require('./scripts/inject-version-plugin');

// Determine which .env file to load
const envFile = `.env.${process.env.NODE_ENV}`;
// Check if the file exists; fallback to default `.env`
const envPath = fs.existsSync(envFile) ? envFile : '.env';
// Load the environment variables
console.log(envPath);
const env = require('dotenv').config({ path: path.resolve(__dirname, envPath) }).parsed;
// Convert variables to be accessible in Webpack
const envKeys = Object.keys(env || {}).reduce((acc, key) => {
    acc[`process.env.${key}`] = JSON.stringify(env[key]);
    return acc;
}, {});

const HtmlWebpackPlugin = require('html-webpack-plugin');
const deps = require('./package.json').dependencies;

const printCompilationMessage = require('./compilation.config.js');

const packageJsonPath = path.resolve(__dirname, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

const isStart = process.env.npm_lifecycle_event === 'start';
const isBuild = process.env.npm_lifecycle_event === 'build';

if (isStart) {
    const [major, minor, patch] = packageJson.version.split('.').map(Number);
    const newPatch = (isNaN(patch) ? 0 : patch) + 1;
    const newVersion = `${major}.${minor}.${newPatch}`;
    packageJson.version = newVersion;
    fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
    console.log(`🔧 Updated version patch to ${newVersion}`);
}

const mfeScopeName = 'reportstockbagibarang';

module.exports = (_, argv) => ({
    output: {
        // path: path.resolve(__dirname, `dist${process.env.REACT_APP_PUBLIC_PATH}`),
        publicPath: process.env.REACT_APP_PUBLIC_PATH
    },

    resolve: {
        extensions: ['.tsx', '.ts', '.jsx', '.js', '.json']
    },

    devServer: {
        port: 3967,
        headers: {
            'Access-Control-Allow-Origin': '*' // Allow requests from any origin
        },
        static: {
            directory: path.join(__dirname, 'public'), // ✅ ini penting!
            publicPath: process.env.REACT_APP_PUBLIC_PATH
        },
        // historyApiFallback: true,
        historyApiFallback: {
            index: process.env.REACT_APP_PUBLIC_PATH || '/index.html'
        },
        watchFiles: [path.resolve(__dirname, 'src')],
        onListening: function (devServer) {
            const port = devServer.server.address().port;

            printCompilationMessage('compiling', port);

            devServer.compiler.hooks.done.tap('OutputMessagePlugin', (stats) => {
                setImmediate(() => {
                    if (stats.hasErrors()) {
                        printCompilationMessage('failure', port);
                    } else {
                        printCompilationMessage('success', port);
                    }
                });
            });
        }
    },

    module: {
        rules: [
            {
                test: /\.m?js/,
                type: 'javascript/auto',
                resolve: {
                    fullySpecified: false
                }
            },
            {
                test: /\.(css|s[ac]ss)$/i,
                use: ['style-loader', 'css-loader', 'postcss-loader']
            },
            {
                test: /\.(ts|tsx|js|jsx)$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader'
                }
            },
            {
                test: /\.json$/,
                type: 'json', // ✅ built-in di Webpack 5
            }
        ]
    },

    plugins: [
        new InjectVersionPlugin({ name: mfeScopeName }),
        new ModuleFederationPlugin({
            name: mfeScopeName,
            filename: 'remoteEntry.js',
            remotes: {

            },
            exposes: {
                './AppVersion': './src/AppVersion',
                './MainRoutes': './src/MainRoutes'
            },
            shared: {
                ...deps,
                react: {
                    singleton: true,
                    requiredVersion: deps.react
                },
                'react-dom': {
                    singleton: true,
                    requiredVersion: deps['react-dom']
                },
                'react-router-dom': {
                    singleton: true,
                    requiredVersion: deps['react-router-dom']
                }
            }
        }),
        ...(isStart
                ? [
                    new HtmlWebPackPlugin({
                        template: './src/index.html',
                        templateParameters: env
                    })
                ]
                : [
                    new HtmlWebPackPlugin({
                        template: './src/internal/assets/forbidden.html',
                        templateParameters: env
                    })
                ]
        ),
        new Dotenv({
            path: `${envPath}`, // Dynamically load environment-specific .env file
            safe: true // Optionally use .env.example for validation
        })
    ],
    optimization: {
        splitChunks: {
            maxSize: 70000,
            minChunks: 1
        }
    }
});
