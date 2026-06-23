const minimum = [22, 12, 0];
const current = process.versions.node.split('.').map(Number);

const comparison = current.reduce((result, part, index) => {
  if (result !== 0) return result;
  return part - minimum[index];
}, 0);
const supported = comparison >= 0;

if (!supported) {
  console.error(
    `MonoBoard requires Node.js ${minimum.join('.')} or newer; found ${process.versions.node}. ` +
      'Install a supported Node.js version and try again.',
  );
  process.exit(1);
}
