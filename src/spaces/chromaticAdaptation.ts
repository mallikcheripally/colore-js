/** Bradford chromatic adaptation between the CSS D50 and D65 white points. */

type Xyz = [number, number, number];

function multiply3x3(matrix: readonly (readonly number[])[], xyz: Xyz): Xyz {
  const [x, y, z] = xyz;
  return [
    matrix[0][0] * x + matrix[0][1] * y + matrix[0][2] * z,
    matrix[1][0] * x + matrix[1][1] * y + matrix[1][2] * z,
    matrix[2][0] * x + matrix[2][1] * y + matrix[2][2] * z,
  ];
}

const D65_TO_D50 = [
  [1.0479297925449969, 0.022946870601609652, -0.05019226628920524],
  [0.02962780877005599, 0.9904344267538799, -0.017073799063418826],
  [-0.009243040646204504, 0.015055191490298152, 0.7518742814281371],
] as const;

const D50_TO_D65 = [
  [0.955473421488075, -0.02309845494876471, 0.06325924320057072],
  [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323],
  [0.012314014864481998, -0.020507649298898964, 1.330365926242124],
] as const;

export function xyzD65ToD50(x: number, y: number, z: number): Xyz {
  return multiply3x3(D65_TO_D50, [x, y, z]);
}

export function xyzD50ToD65(x: number, y: number, z: number): Xyz {
  return multiply3x3(D50_TO_D65, [x, y, z]);
}
