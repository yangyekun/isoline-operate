'use strict';
//样条之拉格朗日Lagrange(一元全区间)插值函数

export default function LagrangeCurve(originPoint, option) {
  //分割曲线的数量
  let perseg = option.pointsPerSeg || 5
  let divisions = perseg * (originPoint.length - 1)
  
  const points = [];
  for (let d = 0; d <= divisions; d++) {
    let t = d / divisions
    let i = d / perseg
    let index = i | 0
    if(i == index){
      points.push(originPoint[i])
      continue
    }

    let point = GetValueLagrange(originPoint, t)
    if(point){
      //point[0] = (i - index) * (originPoint[index + 1][0] - originPoint[index][0]) + originPoint[index][0]
      points.push(point);
    }
  }

  return points;
}

//一元全区间等距插值
function GetValueLagrange(points, t){ 
  //根据拉格朗日算法，计算t位置处的y值
  let n = points.length
  let rx = 0, ry = 0

  // 特例处理
  if (n < 1) {
    return null;
  }
  if (n == 1) { 
    return points[0]; 
  }
  if (n == 2){ 
    let x0 = points[0][0]; 
    let x1 = points[1][0]; 
    let y0 = points[0][1]; 
    let y1 = points[1][1]; 
    rx = x0 + (x1 - x0) * t;
    ry = y0 + (y1 - y0) * t;

    return [rx, ry];
  }

  let xStep = 1 / (n - 1);  
  
  // 开始插值
  let i = t > 0 ? Math.ceil(t / xStep) : 0
  
  let k = i - 4
  if (k < 0) {
    k = 0;
  }

  let m = i + 3;
  if (m > n - 1) {
    m = n - 1;
  }

  let s, xi, xj
  for (i = k; i <= m; i++){ 
    s = 1; 
    xi = i * xStep;

    for (let j = k; j <= m; j++){
      if (j != i){ 
        xj = j * xStep;
        // 拉格朗日插值公式
        s = s * (t - xj) / (xi - xj);
      }
    }

    rx = rx + s * points[i][0]; 
    ry = ry + s * points[i][1]; 
  }

  return [rx, ry];
}
