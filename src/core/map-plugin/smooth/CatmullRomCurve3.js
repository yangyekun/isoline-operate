'use strict';
//绘制曲线
//使用Catmull-Rom算法， 从一系列的点创建一条平滑的三维样条曲线。
//每次取四个点:当前点的前一个点，当前点，当前点之后的第一个点，当前点之后的第二个点
// 问题：可能不过点

const px = new CubicPoly(), py = new CubicPoly()

export default function CatmullRomCurve3(originPoint, option) {
  //分割曲线的数量
  let divisions = option.pointsPerSeg || 5
  divisions *= originPoint.length
  
  const points = [];
  for (let d = 0; d <= divisions; d++) {
    points.push(getPoint(originPoint, d / divisions, option));
  }

  return points;
}

function getPoint(points, t, option) {
  //let type = 'CatmullRomCurve3'; 

  //该曲线是否闭合
  let closed = option.closed
  //曲线的类型，默认值为centripetal. 可能的值为centripetal、chordal和catmullrom。
  let curveType = option.curveType || 'centripetal'
  //曲线的张力，默认为0.5。当type为catmullrom时，定义catmullrom的张力。
  let tension = option.tension || 0.5;

  const l = points.length;
  const p = (l - (closed ? 0 : 1)) * t;
  let intPoint = Math.floor(p);
  let weight = p - intPoint;

  if (closed) {
    intPoint += intPoint > 0 ? 0 : (Math.floor(Math.abs(intPoint) / l) + 1) * l;
  } else if (weight === 0 && intPoint === l - 1) {
    intPoint = l - 2;
    weight = 1;
  }

  let tmp;
  let p0, p3; // 4 points (p1 & p2 defined below)
  if (closed || intPoint > 0) {
    p0 = points[(intPoint - 1) % l];
  } else {
    // extrapolate first point
    tmp = subVectors(points[0], points[1])
    tmp = addVectors(tmp, points[0])
    p0 = tmp;
  }

  const p1 = points[intPoint % l];
  const p2 = points[(intPoint + 1) % l];

  if (closed || intPoint + 2 < l) {
    p3 = points[(intPoint + 2) % l];
  } else {
    // extrapolate last point
    tmp = subVectors(points[l - 1], points[l - 2])
    tmp = addVectors(tmp, points[l - 1]);
    p3 = tmp;
  }

  if (curveType === 'centripetal' || curveType === 'chordal') {
    // init Centripetal / Chordal Catmull-Rom
    //const pow = curveType === 'chordal' ? 0.5 : 0.25;
    const pow = tension;
    let dt0 = Math.pow(distanceToSquared(p0, p1), pow);
    let dt1 = Math.pow(distanceToSquared(p1, p2), pow);
    let dt2 = Math.pow(distanceToSquared(p2, p3), pow);

    // safety check for repeated points
    if (dt1 < 1e-4) dt1 = 1.0;
    if (dt0 < 1e-4) dt0 = dt1;
    if (dt2 < 1e-4) dt2 = dt1;

    px.initNonuniformCatmullRom(p0[0], p1[0], p2[0], p3[0], dt0, dt1, dt2);
    py.initNonuniformCatmullRom(p0[1], p1[1], p2[1], p3[1], dt0, dt1, dt2);
  } else if (curveType === 'catmullrom') {
    px.initCatmullRom(p0[0], p1[0], p2[0], p3[0], tension);
    py.initCatmullRom(p0[1], p1[1], p2[1], p3[1], tension);
  }

  return [px.calc(weight), py.calc(weight)];
};

function subVectors(a, b) {
  return [a[0] - b[0], a[1] - b[1]]
}
function addVectors(a, b) {
  return [a[0] + b[0], a[1] + b[1]]
}
function distanceToSquared(point, v) {
  const dx = point[0] - v[0], dy = point[1] - v[1]
  return dx * dx + dy * dy;
}

function CubicPoly() {
  let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
	/*
	 * Compute coefficients for a cubic polynomial
	 *   p(s) = c0 + c1*s + c2*s^2 + c3*s^3
	 * such that
	 *   p(0) = x0, p(1) = x1
	 *  and
	 *   p'(0) = t0, p'(1) = t1.
	 */
  function init(x0, x1, t0, t1) {
    c0 = x0;
    c1 = t0;
    c2 = - 3 * x0 + 3 * x1 - 2 * t0 - t1;
    c3 = 2 * x0 - 2 * x1 + t0 + t1;
  }

  return {
    initCatmullRom: function (x0, x1, x2, x3, tension) {
      init(x1, x2, tension * (x2 - x0), tension * (x3 - x1));
    },
    initNonuniformCatmullRom: function (x0, x1, x2, x3, dt0, dt1, dt2) {
      // compute tangents when parameterized in [t1,t2]
      let t1 = (x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1;
      let t2 = (x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2;
      // rescale tangents for parametrization in [0,1]
      t1 *= dt1;
      t2 *= dt1;
      init(x1, x2, t1, t2);
    },
    calc: function (t) {
      const t2 = t * t;
      const t3 = t2 * t;
      return c0 + c1 * t + c2 * t2 + c3 * t3;
    }
  };
}