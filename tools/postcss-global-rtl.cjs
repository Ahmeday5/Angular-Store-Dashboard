// Mirrors Bootstrap and the global styles for Arabic. Component styles are left alone: they use
// logical properties, and Angular's style scoping does not work with the selectors this adds.
const postcssRtl = require('postcss-rtlcss');

module.exports = () => {
  const plugin = postcssRtl({
    mode: 'combined',
    // `:where` adds no specificity, so a mirrored rule wins and loses exactly as it did before.
    ltrPrefix: ":where([dir='ltr'])",
    rtlPrefix: ":where([dir='rtl'])",
    bothPrefix: ':where([dir])',
  });
  return {
    postcssPlugin: 'global-rtl',
    Once(root, helpers) {
      const file = root.source?.input.file ?? '';
      if (!/[\\/]src[\\/]app[\\/]/.test(file)) plugin.Once(root, helpers);
    },
  };
};
module.exports.postcss = true;
