import {
  audit,
  generateSystem,
} from '../../src/fn/index';

describe('Standalone Advanced Functions', () => {

  describe('Audit Functions', () => {
    it('should audit color systems', () => {
      const result = audit({
        text: '#777777',
        background: '#ffffff',
      });

      expect(Object.keys(result).sort()).toEqual(['checked', 'issues', 'passed']);
      expect(result.issues[0]).toMatchObject({ type: 'contrast', severity: 'error', colors: ['text', 'background'] });
    });
  });

  describe('System Functions', () => {
    it('should generate color system', () => {
      const system = generateSystem('#3b82f6');
      expect(system).toHaveProperty('light');
      expect(system).toHaveProperty('dark');
      expect(system.light).toHaveProperty('primary');
      expect(system.dark).toHaveProperty('primary');
    });

  });

  describe('Integration', () => {
    it('should work together: system → audit → DTCG export', () => {
      const system = generateSystem('#3b82f6');

      const auditResult = audit({
        text: system.light!.text.hex(),
        background: system.light!.background.hex(),
        primary: system.light!.primaryBase!.hex(),
      });
      expect(auditResult.issues.filter(i => i.type === 'contrast').length).toBeDefined();

      const dtcg = system.toDTCG() as any;
      expect(dtcg.colors.light.text.$value.hex).toBe(system.light!.text.hex());
      expect(dtcg.colors.dark.background.$value.hex).toBe(system.dark!.background.hex());
    });
  });
});
