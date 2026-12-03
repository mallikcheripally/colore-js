/**
 * Design Tokens Community Group (DTCG 2025.10) output types for
 * `ColorSystem.toDTCG()`. colore-js writes this format; it does not parse it.
 */

export type DTCGColorSpace = 'srgb' | 'display-p3' | 'oklch';

export interface DTCGColorValue {
  colorSpace: DTCGColorSpace;
  components: number[];
  alpha?: number;
  hex?: string;
}

export interface DTCGToken {
  $type?: string;
  $description?: string;
  $value: DTCGColorValue;
}

export interface DTCGGroup {
  $type?: string;
  $description?: string;
  [key: string]: DTCGToken | DTCGGroup | string | undefined;
}

export type DTCGDocument = DTCGGroup & {
  $schema?: string;
};
