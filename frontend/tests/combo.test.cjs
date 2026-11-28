const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const filename = path.resolve(__dirname, '../app/lib/combo.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const comboModule = new Module(filename, module);
comboModule._compile(compiled, filename);
const { COMBO, comboContents, clampQuantity, isComboProduct } = comboModule.exports;

test('one combo contains the four supplied bottle quantities at the actual price', () => {
  assert.equal(COMBO.price, 299);
  assert.deepEqual(comboContents.map(p => [p.name, p.size]), [
    ['Floor Cleaner Concentrate', '100 ml'], ['Glass Cleaner', '250 ml'],
    ['Dish Wash Liquid', '250 ml'], ['Toilet Cleaner', '250 ml'],
  ]);
});
test('checkout resolves only a priced catalog combo with a real product ID', () => {
  assert.equal(isComboProduct({ product_id: 8, name: 'AR CLEAN Combo Pack', selling_price: 299 }), true);
  assert.equal(isComboProduct({ product_id: 9, title: 'Home Cleaning Combo Pack', price: 299 }), true);
  assert.equal(isComboProduct({ name: 'AR CLEAN Combo Pack', price: 299 }), false);
  assert.equal(isComboProduct({ product_id: 10, name: 'Wellness Combo', price: 299 }), false);
  assert.equal(isComboProduct({ product_id: 11, name: 'AR CLEAN Combo Pack', selling_price: 399, price: 299 }), false);
  assert.equal(isComboProduct(null), false);
});
test('stored cart quantities are finite, whole packs with bounded totals', () => {
  for (const value of [NaN, Infinity, -1, -100]) assert.equal(clampQuantity(value), 0);
  assert.equal(clampQuantity(2.8), 2);
  assert.equal(clampQuantity(999), 20);
  assert.equal(clampQuantity(0), 0);
  assert.equal(clampQuantity(2) * COMBO.price, 598);
});
