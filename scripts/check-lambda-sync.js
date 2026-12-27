const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const template = fs.readFileSync(path.join(root, 'infrastructure/cloudformation/template.yaml'), 'utf8');

function inlineCode(resourceName) {
  const start = template.indexOf(`  ${resourceName}:\n`);
  if (start < 0) throw new Error(`Missing resource ${resourceName}`);
  const marker = '      Code:\n        ZipFile: |\n';
  const markerAt = template.indexOf(marker, start);
  if (markerAt < 0) throw new Error(`Missing inline ZipFile for ${resourceName}`);
  const bodyStart = markerAt + marker.length;
  const lines = template.slice(bodyStart).split('\n');
  const code = [];
  for (const line of lines) {
    if (line.trim() && !line.startsWith('          ')) break;
    code.push(line.startsWith('          ') ? line.slice(10) : '');
  }
  return code.join('\n').replace(/\n+$/, '');
}

for (const [resource, file] of [
  ['GetItemsFunction', 'src/lambda/get-items.js'],
  ['PutItemsFunction', 'src/lambda/put-items.js'],
]) {
  const source = fs.readFileSync(path.join(root, file), 'utf8').replace(/\n+$/, '');
  if (inlineCode(resource) !== source) {
    console.error(`CloudFormation inline code is out of sync: ${resource} vs ${file}`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log('CloudFormation Lambda code matches the reviewed source files.');
