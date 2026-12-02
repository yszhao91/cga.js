import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile),
    parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.');
const included = new Set(parsed.fileNames.map((file) => path.resolve(file))),
    sources = ['src', 'src-gis'].flatMap((directory) => ts.sys.readDirectory(directory, ['.ts']));
const errors = [];
for (const file of sources) {
    if (!included.has(path.resolve(file))) errors.push(`${file} is missing from type checking`);
    if (file.endsWith('.d.ts')) continue;
    const source = ts.createSourceFile(
        file,
        fs.readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
    );
    const visit = (node) => {
        if (
            (ts.isMethodDeclaration(node) || ts.isFunctionDeclaration(node)) &&
            node.body &&
            !node.body.statements.length
        )
            errors.push(
                `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} empty method ${node.name?.getText(source)}`,
            );
        ts.forEachChild(node, visit);
    };
    visit(source);
}
if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else
    console.log(
        `${sources.length} source files included; no empty function or method declarations`,
    );
