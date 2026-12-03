// Run with: npx tsx examples/color-class-demo.ts

import { Color } from '../dist/index';

console.log('=== Color Class Demo ===\n');

console.log('1. Creating colors from different inputs:');
const red1 = new Color('#ff0000');
const red2 = new Color('rgb(255 0 0)');
const red3 = new Color({ r: 255, g: 0, b: 0 });
const red4 = new Color(0xff0000);
console.log('  From hex:', red1.hex());
console.log('  From rgb string:', red2.hex());
console.log('  From RGB object:', red3.hex());
console.log('  From number:', red4.hex());

console.log('\n2. Static factory methods:');
const blue = Color.rgb(0, 0, 255);
const yellow = Color.hsl(60, 100, 50);
const cyan = Color.oklch(0.9, 0.15, 195);
console.log('  Color.rgb(0, 0, 255):', blue.hex());
console.log('  Color.hsl(60, 100, 50):', yellow.hex());
console.log('  Color.oklch(0.9, 0.15, 195):', cyan.oklch());

console.log('\n3. String output formats:');
const color = new Color('#ff6b35');
console.log('  hex():', color.hex());
console.log('  rgb():', color.rgb());
console.log('  hsl():', color.hsl());
console.log('  oklch():', color.oklch());
console.log('  css():', color.css());

console.log('\n4. Object output formats:');
const rgb = color.toRgb();
const hsl = color.toHsl();
const oklch = color.toOklch();
console.log('  toRgb():', rgb);
console.log('  toHsl():', hsl);
console.log('  toOklch():', oklch);

console.log('\n5. Array and generic outputs:');
console.log('  toArray("srgb"):', color.toArray('srgb'));
console.log('  toArray("hsl"):', color.toArray('hsl'));
console.log('  toObject("oklch"):', color.toObject('oklch'));

console.log('\n6. Properties and utilities:');
console.log('  alpha():', color.alpha());
console.log('  format():', color.format());
console.log('  luminance():', color.luminance().toFixed(4));
console.log('  isLight():', color.isLight());
console.log('  isDark():', color.isDark());
console.log('  isInGamut("srgb"):', color.isInGamut('srgb'));

console.log('\n7. Clone and comparison:');
const cloned = color.clone();
console.log('  Original:', color.hex());
console.log('  Cloned:', cloned.hex());
console.log('  Are equal:', color.equals(cloned));

console.log('\n8. Alpha channel:');
const semiTransparent = new Color('rgb(255 0 0 / 0.5)');
console.log('  Color with alpha:', semiTransparent.rgb());
console.log('  Alpha value:', semiTransparent.alpha());
console.log('  Hex with alpha:', semiTransparent.hex());

console.log('\n9. Round-trip conversions:');
const original = new Color('#3b82f6');
const throughHsl = new Color(original.toHsl());
const throughOklch = new Color(original.toObject('oklch'));
console.log('  Original:', original.hex());
console.log('  Through HSL:', throughHsl.hex());
console.log('  Through OKLCH:', throughOklch.hex());
console.log('  HSL equals original:', original.equals(throughHsl));
console.log('  OKLCH equals original:', original.equals(throughOklch));

console.log('\n10. Error handling with Color.try():');
const validColor = Color.try('#ff0000');
const invalidColor = Color.try('invalid-color');
console.log('  Valid color:', validColor ? validColor.hex() : null);
console.log('  Invalid color:', invalidColor);

console.log('\n=== Demo Complete ===');
