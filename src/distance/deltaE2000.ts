import { ColorError, type InternalColor } from '../core/types';
import { linearRgbToXyz } from '../spaces/xyz';
import { xyzToLab } from '../spaces/lab';

/**
 * CIEDE2000 (ΔE00) adjusts Lab distances for differences in the
 * perception of lightness, chroma, and hue.
 *
 * @param kL Lightness weight, default 1.
 * @param kC Chroma weight, default 1.
 * @param kH Hue weight, default 1.
 */
export function deltaE2000(
  color1: InternalColor,
  color2: InternalColor,
  kL: number = 1,
  kC: number = 1,
  kH: number = 1
): number {
  for (const [name, value] of [['kL', kL], ['kC', kC], ['kH', kH]] as const) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new ColorError(
        `deltaE ${name} weight must be a finite number greater than 0, got ${String(value)}` +
        (typeof value === 'string' ? '. deltaE is CIEDE2000; use deltaEOK for the OKLab distance' : '')
      );
    }
  }

  // Convert to Lab via XYZ
  const [x1, y1, z1] = linearRgbToXyz(color1.r, color1.g, color1.b);
  const [L1, a1, b1] = xyzToLab(x1, y1, z1);

  const [x2, y2, z2] = linearRgbToXyz(color2.r, color2.g, color2.b);
  const [L2, a2, b2] = xyzToLab(x2, y2, z2);

  // Step 1: Calculate C1, C2, and C_bar
  const C1 = Math.sqrt(a1 * a1 + b1 * b1);
  const C2 = Math.sqrt(a2 * a2 + b2 * b2);
  const C_bar = (C1 + C2) / 2;

  // Step 2: Calculate G
  const C_bar_pow7 = Math.pow(C_bar, 7);
  const G = 0.5 * (1 - Math.sqrt(C_bar_pow7 / (C_bar_pow7 + Math.pow(25, 7))));

  // Step 3: Calculate a'1, a'2
  const a1_prime = a1 * (1 + G);
  const a2_prime = a2 * (1 + G);

  // Step 4: Calculate C'1, C'2
  const C1_prime = Math.sqrt(a1_prime * a1_prime + b1 * b1);
  const C2_prime = Math.sqrt(a2_prime * a2_prime + b2 * b2);

  // Step 5: Calculate h'1, h'2
  const h1_prime = getHuePrime(a1_prime, b1);
  const h2_prime = getHuePrime(a2_prime, b2);

  // Step 6: Calculate dL', dC', dH'
  const dL_prime = L2 - L1;
  const dC_prime = C2_prime - C1_prime;

  // Calculate dh' (hue difference)
  let dh_prime: number;
  if (C1_prime * C2_prime === 0) {
    dh_prime = 0;
  } else {
    const diff = h2_prime - h1_prime;
    if (Math.abs(diff) <= 180) {
      dh_prime = diff;
    } else if (diff > 180) {
      dh_prime = diff - 360;
    } else {
      dh_prime = diff + 360;
    }
  }

  // Calculate dH'
  const dH_prime = 2 * Math.sqrt(C1_prime * C2_prime) * Math.sin((dh_prime * Math.PI) / 360);

  // Step 7: Calculate L_bar', C_bar', h_bar'
  const L_bar_prime = (L1 + L2) / 2;
  const C_bar_prime = (C1_prime + C2_prime) / 2;

  let h_bar_prime: number;
  if (C1_prime * C2_prime === 0) {
    h_bar_prime = h1_prime + h2_prime;
  } else {
    const sum = h1_prime + h2_prime;
    const diff = Math.abs(h1_prime - h2_prime);
    if (diff <= 180) {
      h_bar_prime = sum / 2;
    } else if (sum < 360) {
      h_bar_prime = (sum + 360) / 2;
    } else {
      h_bar_prime = (sum - 360) / 2;
    }
  }

  // Step 8: Calculate T
  const T =
    1 -
    0.17 * Math.cos(((h_bar_prime - 30) * Math.PI) / 180) +
    0.24 * Math.cos((2 * h_bar_prime * Math.PI) / 180) +
    0.32 * Math.cos(((3 * h_bar_prime + 6) * Math.PI) / 180) -
    0.20 * Math.cos(((4 * h_bar_prime - 63) * Math.PI) / 180);

  // Step 9: Calculate dTheta
  const dTheta =
    30 * Math.exp(-Math.pow((h_bar_prime - 275) / 25, 2));

  // Step 10: Calculate RC
  const C_bar_prime_pow7 = Math.pow(C_bar_prime, 7);
  const RC = 2 * Math.sqrt(C_bar_prime_pow7 / (C_bar_prime_pow7 + Math.pow(25, 7)));

  // Step 11: Calculate SL, SC, SH
  const L_bar_prime_minus_50_squared = Math.pow(L_bar_prime - 50, 2);
  const SL =
    1 + (0.015 * L_bar_prime_minus_50_squared) / Math.sqrt(20 + L_bar_prime_minus_50_squared);
  const SC = 1 + 0.045 * C_bar_prime;
  const SH = 1 + 0.015 * C_bar_prime * T;

  // Step 12: Calculate RT
  const RT = -Math.sin((2 * dTheta * Math.PI) / 180) * RC;

  // Step 13: Calculate deltaE2000
  const term1 = dL_prime / (kL * SL);
  const term2 = dC_prime / (kC * SC);
  const term3 = dH_prime / (kH * SH);
  const term4 = RT * term2 * term3;

  return Math.sqrt(term1 * term1 + term2 * term2 + term3 * term3 + term4);
}

/**
 * Helper function to calculate h' (hue prime) in degrees.
 * @param a_prime - a' value
 * @param b - b value
 * @returns Hue in degrees (0-360)
 */
function getHuePrime(a_prime: number, b: number): number {
  if (a_prime === 0 && b === 0) {
    return 0;
  }

  const hue = Math.atan2(b, a_prime) * (180 / Math.PI);
  return hue >= 0 ? hue : hue + 360;
}
