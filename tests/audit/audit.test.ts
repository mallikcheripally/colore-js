import { Color } from '../../src/core/Color';
import { audit } from '../../src/audit/auditor';
import { detectPairs } from '../../src/audit/pairDetector';
import type { AuditInput, AuditOptions } from '../../src/audit/types';

describe('Audit Module', () => {
  describe('Pair Detection', () => {
    it('should detect text/bg pairs', () => {
      const names = ['text-primary', 'bg-primary', 'text-secondary', 'bg-secondary'];
      const pairs = detectPairs(names);

      expect(pairs).toHaveLength(2);
      expect(pairs).toContainEqual({ fg: 'text-primary', bg: 'bg-primary' });
      expect(pairs).toContainEqual({ fg: 'text-secondary', bg: 'bg-secondary' });
    });

    it('should detect Material Design on-* pattern', () => {
      const names = ['on-surface', 'surface', 'on-primary', 'primary'];
      const pairs = detectPairs(names);

      expect(pairs).toHaveLength(2);
      expect(pairs).toContainEqual({ fg: 'on-surface', bg: 'surface' });
      expect(pairs).toContainEqual({ fg: 'on-primary', bg: 'primary' });
    });

    it('should detect foreground/background pairs', () => {
      const names = ['button-foreground', 'button-background', 'card-fg', 'card-bg'];
      const pairs = detectPairs(names);

      expect(pairs).toHaveLength(2);
      expect(pairs).toContainEqual({ fg: 'button-foreground', bg: 'button-background' });
      expect(pairs).toContainEqual({ fg: 'card-fg', bg: 'card-bg' });
    });

    it('should detect same-prefix text/surface pairs', () => {
      const names = ['primary-text', 'primary-surface', 'error-text', 'error-background'];
      const pairs = detectPairs(names);

      expect(pairs).toHaveLength(2);
      expect(pairs).toContainEqual({ fg: 'primary-text', bg: 'primary-surface' });
      expect(pairs).toContainEqual({ fg: 'error-text', bg: 'error-background' });
    });

    it('pairs canonical bare text/background roles', () => {
      expect(detectPairs(['text', 'background'])).toEqual([
        { fg: 'text', bg: 'background' }
      ]);
    });

    it('matches the exact suffix after a recognized prefix', () => {
      const names = ['text-primary', 'bg-not-primary', 'bg-primary'];

      expect(detectPairs(names)).toContainEqual({
        fg: 'text-primary',
        bg: 'bg-primary'
      });
      expect(detectPairs(['text-primary', 'bg-not-primary'])).toEqual([]);
    });

    it('matches exact prefixes before suffix roles regardless of insertion order', () => {
      expect(detectPairs(['primary-text', 'primary-not-bg', 'primary-bg'])).toEqual([
        { fg: 'primary-text', bg: 'primary-bg' }
      ]);
      expect(detectPairs(['primary-text', 'primary-bg', 'primary-not-bg'])).toEqual([
        { fg: 'primary-text', bg: 'primary-bg' }
      ]);
    });
  });

  describe('Contrast Checking', () => {
    it('auto-detects insufficient contrast for canonical bare roles', () => {
      const result = audit({ text: '#aaaaaa', background: '#ffffff' }, {
        autoPairs: true,
        checkColorBlind: false
      });

      expect(result.passed).toBe(false);
      expect(result.checked).toBe(1);
      expect(result.issues.filter(i => i.severity === 'error')).toContainEqual(expect.objectContaining({
        type: 'contrast',
        colors: ['text', 'background']
      }));
    });

    it('reports invalid explicit pairs and counts only executed pairs', () => {
      const result = audit({ text: '#000000', background: '#ffffff' }, {
        autoPairs: false,
        checkColorBlind: false,
        pairs: [
          ['text', 'background'],
          ['text-typo', 'background']
        ]
      });

      expect(result.passed).toBe(false);
      expect(result.checked).toBe(1);
      expect(result.issues.filter(i => i.severity === 'error')).toContainEqual(expect.objectContaining({
        type: 'configuration',
        colors: ['text-typo', 'background']
      }));
      expect(result.issues.filter(i => i.type === 'contrast').length).toBe(0);
    });

    it('should detect failing WCAG AA contrast', () => {
      const colors: AuditInput = {
        'text': '#777777',
        'background': '#ffffff'
      };

      const result = audit(colors, {
        level: 'aa',
        pairs: [['text', 'background']]
      });

      expect(result.passed).toBe(false);
      expect(result.issues.filter(i => i.severity === 'error')).toHaveLength(1);
      expect(result.issues.filter(i => i.severity === 'error')[0].type).toBe('contrast');
      expect(result.issues.filter(i => i.severity === 'error')[0].colors).toEqual(['text', 'background']);
      expect(result.issues.filter(i => i.severity === 'error')[0].suggestion).toBeDefined();
    });

    it('should pass WCAG AAA contrast', () => {
      const colors: AuditInput = {
        'text': '#000000',
        'background': '#ffffff'
      };

      const result = audit(colors, {
        level: 'aaa',
        pairs: [['text', 'background']]
      });

      expect(result.passed).toBe(true);
      expect(result.issues.filter(i => i.severity === 'error')).toHaveLength(0);
    });

    it('locks the APCA bronze boundary to canonical grayscale vectors', () => {
      const below = audit({ text: 'rgb(11 11 11)', background: 'rgb(173 173 173)' }, {
        autoPairs: false,
        checkColorBlind: false,
        algorithm: 'apca',
        pairs: [['text', 'background']]
      });
      const passing = audit({ text: 'rgb(11 11 11)', background: 'rgb(174 174 174)' }, {
        autoPairs: false,
        checkColorBlind: false,
        algorithm: 'apca',
        pairs: [['text', 'background']]
      });

      expect(below.issues.filter(i => i.severity === 'error')).toContainEqual(expect.objectContaining({
        type: 'contrast',
        colors: ['text', 'background'],
        required: 60
      }));
      expect(passing.issues.filter(i => i.severity === 'error').filter(issue => issue.type === 'contrast')).toHaveLength(0);
    });
  });

  describe('Gamut Checking', () => {
    it('unconditionally reports a known out-of-sRGB color', () => {
      const colors: AuditInput = {
        // Very saturated color that might be out of sRGB gamut
        'vibrant': 'oklch(60% 0.4 150)'
      };

      const result = audit(colors, {
        autoPairs: false,
        checkColorBlind: false,
        gamut: 'srgb'
      });

      expect(result.issues.filter(i => i.severity === 'warning').filter(warning => warning.type === 'gamut')).toEqual([
        expect.objectContaining({
          colors: ['vibrant'],
          severity: 'warning',
          suggestion: expect.objectContaining({ color: 'vibrant' })
        })
      ]);
    });

    it('should pass P3 gamut check for sRGB colors', () => {
      const colors: AuditInput = {
        'red': '#ff0000',
        'green': '#00ff00',
        'blue': '#0000ff'
      };

      const result = audit(colors, {
        gamut: 'p3'
      });

      expect(result.issues.filter(i => i.severity === 'warning').filter(w => w.type === 'gamut')).toHaveLength(0);
    });
  });

  describe('Distinction Checking', () => {
    it('reports equal values assigned to distinct semantic roles', () => {
      const result = audit({ primary: '#0066cc', secondary: '#0066cc' }, {
        autoPairs: false,
        checkColorBlind: false
      });

      expect(result.issues.filter(i => i.severity === 'warning')).toContainEqual(expect.objectContaining({
        type: 'distinction',
        colors: ['primary', 'secondary'],
        actual: 0
      }));
    });

    it('should detect colors that are too similar', () => {
      const colors: AuditInput = {
        'primary': '#0066cc',
        'secondary': '#0066cd', // Almost identical
        'accent': '#ff6600'
      };

      const result = audit(colors, {
        minDeltaE: 0.2  // Use Delta E OK scale
      });

      expect(result.issues.filter(i => i.severity === 'warning').some(w =>
        w.type === 'distinction' &&
        w.colors.includes('primary') &&
        w.colors.includes('secondary')
      )).toBe(true);
    });

    it('should not flag distinct colors', () => {
      const colors: AuditInput = {
        'red': '#cc0000',
        'green': '#00cc00',
        'blue': '#0000cc'
      };

      const result = audit(colors, {
        minDeltaE: 0.3  // Use a smaller threshold for Delta E OK (0-1 scale)
      });

      expect(result.issues.filter(i => i.severity === 'warning').filter(w => w.type === 'distinction')).toHaveLength(0);
    });
  });

  describe('Color Blindness Checking', () => {
    it('reports zero distinction for identical semantic roles under CVD', () => {
      const result = audit({
        'error-color': '#336699',
        'success-color': '#336699'
      }, {
        autoPairs: false,
        cvdTypes: ['deuteranopia'],
        minDeltaE: 0,
        minCvdDeltaE: 1
      });

      const cvdWarnings = result.issues.filter(i => i.severity === 'warning').filter(w =>
        w.type === 'colorblind' &&
        w.cvdType === 'deuteranopia'
      );

      expect(cvdWarnings).toEqual([
        expect.objectContaining({
          colors: ['error-color', 'success-color'],
          cvdType: 'deuteranopia',
            actual: 0,
            required: 1
        })
      ]);
    });

    it('reports an already-failing pair once, not again per CVD type', () => {
      const result = audit({ text: '#336699', background: '#336699' }, {
        autoPairs: false,
        pairs: [['text', 'background']],
        cvdTypes: ['protanopia', 'deuteranopia', 'tritanopia'],
        level: 'aa',
        minDeltaE: 0
      });

      expect(result.issues.filter(i => i.severity === 'error').filter(error => error.type === 'contrast')).toEqual([
        expect.objectContaining({
          colors: ['text', 'background'],
          actual: 1, required: 4.5
        })
      ]);
      expect(result.issues.filter(i => i.severity === 'warning').filter(warning => warning.type === 'colorblind')).toEqual([]);
    });

    it('warns when a pair passes normally but fails under a CVD simulation', () => {
      // #ff3333 on #111111 is 5.19:1, but only ~4.24:1 for protanopes.
      const result = audit({ text: '#ff3333', background: '#111111' }, {
        autoPairs: false,
        pairs: [['text', 'background']],
        cvdTypes: ['protanopia'],
        level: 'aa'
      });

      expect(result.issues.filter(i => i.severity === 'error').filter(error => error.type === 'contrast')).toEqual([]);
      expect(result.issues.filter(i => i.severity === 'warning').filter(warning => warning.type === 'colorblind')).toEqual([
        expect.objectContaining({
          colors: ['text', 'background'],
          cvdType: 'protanopia', required: 4.5
        })
      ]);
    });
  });

  describe('Complete Audit', () => {
    it('should perform full audit with auto-detection', () => {
      const colors: AuditInput = {
        'text-primary': '#333333',
        'bg-primary': '#f0f0f0',
        'text-secondary': '#666666',
        'bg-secondary': '#ffffff',
        'error': '#ff0000',
        'warning': '#ffaa00',
        'success': '#00aa00',
        'info': '#0066cc'
      };

      const result = audit(colors, {
        level: 'aa',
        gamut: 'srgb',
        minDeltaE: 0.2,  // Use Delta E OK scale
        cvdTypes: ['deuteranopia'],
        autoPairs: true
      });

      expect(result.checked).toBeGreaterThan(0); // Should auto-detect some pairs

      // One list, errors first, then warnings; passed means no errors.
      const severities = result.issues.map(i => i.severity);
      const firstWarning = severities.indexOf('warning');
      if (firstWarning !== -1) expect(severities.slice(firstWarning)).not.toContain('error');
      expect(result.passed).toBe(!severities.includes('error'));
      for (const issue of result.issues) {
        expect(typeof issue.message).toBe('string');
        expect('details' in issue).toBe(false);
      }
    });

    it('should handle Color instances as input', () => {
      const colors: AuditInput = {
        'black': new Color('#000000'),
        'white': new Color('#ffffff'),
        'darkGray': new Color('#333333')
      };

      const result = audit(colors, {
        pairs: [['black', 'white'], ['darkGray', 'white']]
      });

      expect(result.checked).toBe(2);
      expect(result.passed).toBe(true); // Black on white = 21:1, dark gray on white should also pass
    });

    it('should work with standalone audit function', () => {
      const colors = {
        'text': '#777777',
        'background': '#ffffff'
      };

      const result = audit(colors, {
        level: 'aa',
        pairs: [['text', 'background']]
      });

      expect(result.passed).toBe(false);
      expect(result.issues.filter(i => i.severity === 'error')).toHaveLength(1);
    });
  });
});
