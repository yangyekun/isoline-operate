'use strict';
//样条之抛物线(一元三点)插值函数
//它是根据给定结点上的数值，用抛物插值计算指定插值点处的函数。
//一元三点插值算法是一种精度更高的插值算法，使用这种方法插值出来的曲线不像线性插值算法那样在分段点的地方出现折点，显得更为平滑。
//但它是使用二次函数来进行曲线的拟合，曲线中还是会有不平滑的情况。

export default function ParabolicCurve(originPoint, option) {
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

    let point = GetValueParabolic(originPoint, t)
    if(point){
      //point[0] = (i - index) * (originPoint[index + 1][0] - originPoint[index][0]) + originPoint[index][0]
      points.push(point);
    }
  }

  return points;
}

//一元三点等距插值
function GetValueParabolic(points, t){ 
  //根据抛物线算法，计算t位置处的y值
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

  let xStep = 1 / (n - 1), k, m;  
  
  // 开始插值
  if (t <= xStep) { 
    k = 0; 
    m = 2;
  }else if (t >= (n-3) * xStep) { 
    k = n - 3; 
    m = n - 1;
  }else{ 
    let i = Math.floor(t / xStep) + 1

    if (Math.abs(t - i * xStep) >= Math.abs(t - (i-1) * xStep)){ 
      k = i-2; 
      m = i;
    }else {
      k = i-1; 
      m = i+1;
    }
  }

  let s, xi, xj
  for (let i = k; i <= m; i++){ 
    s = 1; 
    xi = i * xStep;

    for (let j = k; j <= m; j++){
      if (j != i){ 
        xj = j * xStep;
        // 抛物线插值公式
        s = s * (t - xj) / (xi - xj);
      }
    }

    rx = rx + s * points[i][0]; 
    ry = ry + s * points[i][1]; 
  }

  return [rx, ry];
}
