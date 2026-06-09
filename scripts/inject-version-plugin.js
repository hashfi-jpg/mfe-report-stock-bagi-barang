// scripts/inject-version-plugin.js
const pkg = require('../package.json');

class InjectVersionPlugin {
    constructor(options = {}) {
        this.scopeName = options.name;
    }

    apply(compiler) {
        const scope = this.scopeName;

        if (!scope) {
            console.warn('[InjectVersionPlugin] Scope name not provided!');
            return;
        }

        console.log(`[InjectVersionPlugin] Injecting version for scope: ${scope}`);

        compiler.hooks.thisCompilation.tap('InjectVersionPlugin', (compilation) => {
            compilation.hooks.processAssets.tap(
                {
                    name: 'InjectVersionPlugin',
                    stage: compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONS
                },
                (assets) => {
                    const version = pkg.version;
                    const librevoapp_version = pkg['dependencies']['@revoapp/revoapp'];
                    const buildTime = new Date().toISOString();

                    Object.keys(assets).forEach((filename) => {
                        if (filename.includes('remoteEntry.js')) {
                            let source = assets[filename].source();

                            const injected = `
/* Injected Version Info */
globalThis["${scope}"] = globalThis["${scope}"] || {};
globalThis["${scope}"].__version = "${version}";
globalThis["${scope}"].__version_revoapp = "${librevoapp_version}";
globalThis["${scope}"].__buildTime = "${buildTime}";
`;

                            source += '\n' + injected;

                            compilation.updateAsset(filename, new compiler.webpack.sources.RawSource(source));
                        }
                    });
                }
            );
        });
    }
}

module.exports = InjectVersionPlugin;
