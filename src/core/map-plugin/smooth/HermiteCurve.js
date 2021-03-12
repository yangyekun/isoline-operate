'use strict';
//绘制曲线
//埃尔米特。这种算法是由CatmullRom演变而成
//每次取四个点:当前点的前一个点，当前点，当前点之后的第一个点，当前点之后的第二个点

export default function HermiteCurve(originPoint, option) {
  let points = [];
  for(let i = 1; i < originPoint.length - 2; i++){
    points = points.concat(getPoint(originPoint[i - 1], originPoint[i], originPoint[i + 1], originPoint[i + 2], option))
  }

  return points;
}

function getPoint(p0, p1, p2, p3, option) {
  //该曲线是否闭合
  //let closed = option.closed
  //曲线的张力，默认为0.5。
  let tension = option.tension || 0.5;
  //分割曲线的数量
  let divisions = option.pointsPerSeg || 5

  let points = [], px, py, weight
  for(let i = 0; i <= divisions; i++){
    weight = i / divisions
    px = HermitePoint(p0[0], p1[0], p2[0], p3[0], tension, weight)
    py = HermitePoint(p0[1], p1[1], p2[1], p3[1], tension, weight)
    points.push([px, py])
  }

  return points
};

function HermitePoint(p0, p1, p2, p3, t, weight){
  // 参见"游戏编程精粹1"P420
  /* 
    mi = ((1 - alpha) / 2) * ((pi - pi-1) + (pi+1 - pi));
    pt = (2t^3 - 3t^2 + 1)p0 + (t^3 - 2t^2 + t)m0 + (t^3 - t^2)m1 + (-2t^3 + 3t^2)p1

    ====================

    m0 = ((1 - alpha) / 2) * ((p1 - p0) + (p2 - p1));
    m1 = ((1 - alpha) / 2) * ((p2 - p1) + (p3 - p2));

    dest = (((2 * t3) - (3 * t2) + 1) * p1) +
          ((t3 - (2 * t2) + t) * m0) +
          ((t3 - t2) * m1) +
          (((-2 * t3) + (3 * t2)) * p2);

    ====================
 
    m0 = ((1 - alpha) / 2) * (p2 - p0);
    m1 = ((1 - alpha) / 2) * (p3 - p1);

    m0 = ((1 - alpha) / 2) * p2 - ((1 - alpha) / 2) * p0;
    m1 = ((1 - alpha) / 2) * p3 - ((1 - alpha) / 2) * p1;

    ====================

    dest = (((2 * t3) - (3 * t2) + 1) * p1) +
            ((t3 - (2 * t2) + t) * ((1 - alpha) / 2) * p2) +
          -((t3 - (2 * t2) + t) * ((1 - alpha) / 2) * p0) +
            ((t3 - t2) * ((1 - alpha) / 2) * p3) +
          -((t3 - t2) * ((1 - alpha) / 2) * p1) +
            (((-2 * t3) + (3 * t2)) * p2);

    ====================

    c0: -((t3 - (2 * t2) + t) * ((1 - alpha) / 2))
    c1: ((2 * t3) - (3 * t2) + 1) - (t3 - t2) * ((1 - alpha) / 2)
    c2: (t3 - (2 * t2) + t) * ((1 - alpha) / 2) + ((-2 * t3) + (3 * t2))
    c3: (t3 - t2) * ((1 - alpha) / 2)
  */

  let u = weight, u2 = u * weight, u3 = u2 * weight
  
  let c0 = -((u3 - (2 * u2) + u) * ((1 - t) / 2));
  let c1 = ((2 * u3) - (3 * u2) + 1) - (u3 - u2) * ((1 - t) / 2);
  let c2 = (u3 - (2 * u2) + u) * ((1 - t) / 2) + ((-2 * u3) + (3 * u2));
  let c3 = (u3 - u2) * ((1 - t) / 2);

  return c0 * p0 + c1 * p1 + c2 * p2 + c3 * p3
}

function HermitePoint2(p0, p1, p2, p3, alpha, weight){
  let t = weight, t2 = t * t, t3 = t2 * t
  //let m0 = ((1 - alpha) / 2) * ((p1 - p0) + (p2 - p1));
  let m0 = ((1 - alpha) / 2) * (p2 - p0);
  //let m1 = ((1 - alpha) / 2) * ((p2 - p1) + (p3 - p2));
  let m1 = ((1 - alpha) / 2) * (p3 - p1);

  let dest = (((2 * t3) - (3 * t2) + 1) * p1) +
          ((t3 - (2 * t2) + t) * m0) +
          ((t3 - t2) * m1) +
          (((-2 * t3) + (3 * t2)) * p2);
  
  return dest
}