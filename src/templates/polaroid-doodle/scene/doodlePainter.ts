import * as THREE from "three";

// High-craft smooth geometry builders for the Korean-minimalist 3D studio.
// All shapes use dense curve subdivisions and smooth bevels (zero low-poly facets).

export function createSmoothPolaroidFrameGeometry(
  width = 1.38,
  height = 1.66,
  depth = 0.075
): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  const r = 0.09;
  const hw = width / 2;
  const hh = height / 2;

  outer.moveTo(-hw + r, -hh);
  outer.lineTo(hw - r, -hh);
  outer.quadraticCurveTo(hw, -hh, hw, -hh + r);
  outer.lineTo(hw, hh - r);
  outer.quadraticCurveTo(hw, hh, hw - r, hh);
  outer.lineTo(-hw + r, hh);
  outer.quadraticCurveTo(-hw, hh, -hw, hh - r);
  outer.lineTo(-hw, -hh + r);
  outer.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  // Instant-film inner photo cutout (wider bottom Polaroid chin)
  const hole = new THREE.Path();
  const padX = 0.13;
  const padTop = 0.13;
  const padBottom = 0.38;
  const ix0 = -hw + padX;
  const ix1 = hw - padX;
  const iy0 = -hh + padBottom;
  const iy1 = hh - padTop;
  const ir = 0.035;

  hole.moveTo(ix0 + ir, iy0);
  hole.lineTo(ix1 - ir, iy0);
  hole.quadraticCurveTo(ix1, iy0, ix1, iy0 + ir);
  hole.lineTo(ix1, iy1 - ir);
  hole.quadraticCurveTo(ix1, iy1, ix1 - ir, iy1);
  hole.lineTo(ix0 + ir, iy1);
  hole.quadraticCurveTo(ix0, iy1, ix0, iy1 - ir);
  hole.lineTo(ix0, iy0 + ir);
  hole.quadraticCurveTo(ix0, iy0, ix0 + ir, iy0);
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 8,
    curveSegments: 24,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createSmoothHeartCharmGeometry(scale = 0.56): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.78 * scale);
  shape.bezierCurveTo(
    0.92 * scale,
    -0.25 * scale,
    1.04 * scale,
    0.58 * scale,
    0.46 * scale,
    0.82 * scale
  );
  shape.bezierCurveTo(
    0.16 * scale,
    0.94 * scale,
    0.02 * scale,
    0.72 * scale,
    0,
    0.54 * scale
  );
  shape.bezierCurveTo(
    -0.02 * scale,
    0.72 * scale,
    -0.16 * scale,
    0.94 * scale,
    -0.46 * scale,
    0.82 * scale
  );
  shape.bezierCurveTo(
    -1.04 * scale,
    0.58 * scale,
    -0.92 * scale,
    -0.25 * scale,
    0,
    -0.78 * scale
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14 * scale,
    bevelEnabled: true,
    bevelThickness: 0.09 * scale,
    bevelSize: 0.075 * scale,
    bevelSegments: 10,
    curveSegments: 32,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}
