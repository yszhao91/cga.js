import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import prettier from 'prettier';

const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.');
const program = ts.createProgram(parsed.fileNames, parsed.options);
const files = new Set(
    program
        .getSourceFiles()
        .filter(
            (source) =>
                !source.isDeclarationFile &&
                ['src', 'src-gis'].some((directory) =>
                    path.resolve(source.fileName).startsWith(path.resolve(directory) + path.sep),
                ),
        )
        .map((source) => path.resolve(source.fileName)),
);
async function collect(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory() && !['dist', 'cache'].includes(entry.name)) await collect(file);
        else if (entry.isFile() && /\.(?:ts|cts|mts|cjs|mjs|vue|html|json)$/.test(file))
            files.add(file);
    }
}
for (const directory of ['tests', 'scripts', 'examples', 'docs/.vitepress', '.release'])
    await collect(directory);
files.add('vite.config.ts');
let failures = 0;
for (const file of files) {
    const input = await fs.readFile(file, 'utf8');
    const options = { ...(await prettier.resolveConfig(file)), filepath: file };
    if (process.argv.includes('--write'))
        await fs.writeFile(file, await prettier.format(input, options));
    else if (!(await prettier.check(input, options))) {
        console.error(file);
        failures++;
    }
}
if (failures) process.exitCode = 1;
console.log(`${files.size} maintained source, test, tooling and theme files checked`);
