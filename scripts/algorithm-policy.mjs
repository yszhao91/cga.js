import path from 'node:path';
import ts from 'typescript';

const adapters = new Set([
    'src/glview.ts',
    'src/diamondMaterialShader.ts',
    'src/effect/breath-light.ts',
    'src/csg/three.ts',
]);

/** Source-level policy, including re-exports, import types and indirect loading. */
export function sourceAlgorithmErrors(file, text) {
    file = file.replaceAll('\\', '/');
    const errors = [],
        source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const reject = (node, message) =>
        errors.push(
            `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${message}`,
        );
    const check = (node) => {
        if (!ts.isStringLiteralLike(node)) {
            reject(node, 'Computed module loading is forbidden');
            return;
        }
        const id = node.text;
        if (adapters.has(file) && (id === 'three' || id.startsWith('three/addons/'))) return;
        if (!id.startsWith('.')) {
            reject(node, `External algorithm/runtime import: ${id}`);
            return;
        }
        const target = path.posix.normalize(
            path.posix.join(path.posix.dirname(file), id.split('?')[0]),
        );
        if (!/^(src|src-gis)\//.test(target) || target.split('/').includes('node_modules'))
            reject(node, `Algorithm import escapes internal source: ${id}`);
        else if (/\.[a-z\d]+$/i.test(target) && !/\.(ts|glsl)$/.test(target))
            reject(node, `Algorithm source must be TypeScript (GPU chunks may be GLSL): ${id}`);
    };
    const visit = (node) => {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier)
            check(node.moduleSpecifier);
        if (ts.isImportTypeNode(node)) {
            if (ts.isLiteralTypeNode(node.argument)) check(node.argument.literal);
            else reject(node, 'Computed import type is forbidden');
        }
        if (
            ts.isCallExpression(node) &&
            (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
                (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
        )
            node.arguments[0]
                ? check(node.arguments[0])
                : reject(node, 'Missing module identifier');
        ts.forEachChild(node, visit);
    };
    visit(source);
    return errors;
}

/** Rollup/Vite gate: even a transitive import cannot bundle a package into a core build. */
export function internalAlgorithmPlugin(root) {
    return {
        name: 'cga-internal-algorithms',
        generateBundle() {
            const sourceRoots = ['src', 'src-gis'].map((d) => path.resolve(root, d) + path.sep);
            for (const id of this.getModuleIds()) {
                if (id.startsWith('\0')) continue;
                const clean = id.split('?')[0];
                if (!sourceRoots.some((directory) => path.resolve(clean).startsWith(directory)))
                    this.error('Core bundle contains non-internal module: ' + id);
            }
        },
    };
}
