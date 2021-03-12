'use strict';
//绘制曲线
//使用Catmull-Rom算法， 从一系列的点创建一条平滑的三维样条曲线。
//每次取四个点:当前点的前一个点，当前点，当前点之后的第一个点，当前点之后的第二个点

export default function CatmullRomCurve(originPoint, option) {
  let points = [];
  for(let i = 1; i < originPoint.length - 2; i++){
    points = points.concat(getPoint(originPoint[i - 1], originPoint[i], originPoint[i + 1], originPoint[i + 2], option))
  }

  return points;
}

function getPoint(p0, p1, p2, p3, option) {
  //该曲线是否闭合
  //let closed = option.closed
  //曲线的张力，默认为0.5。当type为catmullrom时，定义catmullrom的张力。
  let tension = option.tension || 0.5;
  //分割曲线的数量
  let divisions = option.pointsPerSeg || 5

  let points = [], px, py, weight
  for(let i = 0; i <= divisions; i++){
    weight = i / divisions
    px = CatmullRomPoint(p0[0], p1[0], p2[0], p3[0], tension, weight)
    py = CatmullRomPoint(p0[1], p1[1], p2[1], p3[1], tension, weight)
    points.push([px, py])
  }

  return points
};

function CatmullRomPoint(p0, p1, p2, p3, t, weight){
  let c0 = p1;
  let c1 = (p2 - p0) * t;
  let c2 = (p2 - p1) * 3 - (p3 - p1) * t - (p2 - p0) * 2 * t;
  let c3 = (p2 - p1) * -2 + (p3 - p1) * t + (p2 - p0) * t;

  return calc(c0, c1, c2, c3, weight)
}
function calc(c0, c1, c2, c3, weight) {
  const w2 = weight * weight;
  const w3 = w2 * weight;
  return c0 + c1 * weight + c2 * w2 + c3 * w3;
}

function CatmullRomPoint2(p0, p1, p2, p3, t, weight){
  let u = weight, u2 = u * weight, u3 = u2 * weight
  
  let c0 = (-u3 + 2 * u2 - u) * 0.5;
  let c1 = ( 3 * u3 - 5 * u2 + 2) * 0.5;
  let c2 = (-3 * u3 + 4 * u2 + u) * 0.5;
  let c3 = ( u3 - u2) * 0.5;

  return c0 * p0 + c1 * p1 + c2 * p2 + c3 * p3
}