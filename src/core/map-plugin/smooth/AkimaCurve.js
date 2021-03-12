'use strict';
//样条之Akima光滑插值函数

export default function AkimaCurve(originPoint, option) {
  //分割曲线的数量
  let perseg = option.pointsPerSeg || 5
  let divisions = perseg * (originPoint.length - 1)
  //let tension = option.tension || 0.5;

  let px = [], py = []
  originPoint.forEach(item => {
    px.push(item[0])
    py.push(item[1])
  })
  
  const points = [];
  for (let d = 0; d <= divisions; d++) {
    let t = d / divisions
    let i = d / perseg
    let index = i | 0
    if(i == index){
      points.push(originPoint[i])
      continue
    }

    //let x = (i - index) * (originPoint[index + 1][0] - originPoint[index][0]) + originPoint[index][0]
    let x = GetValueAkima(px, t, index)
    let y = GetValueAkima(py, t, index)
    points.push([x, y]);
  }

  return points;
}

//Akima光滑插值
function GetValueAkima(points, t, index){ 
  //index: 最接近t位置处的点的x下标
  let n = points.length
  let rx = 0, ry = 0

  // 特例处理
  if (n < 1) {
    return null;
  }
  if (n == 1) { 
    return points[0]; 
  }
  if(n == 2){
    let x0 = points[0][0]; 
    let x1 = points[1][0]; 
    rx = x0 + (x1 - x0) * t;

    let y0 = points[0][1]; 
    let y1 = points[1][1]; 
    ry = y0 + (y1 - y0) * t;

    return [rx, ry];
  }

  let xStep = 1 / (n - 1)
  
  // 开始插值
  //初值
  let s = [0, 0, 0, 0, 0]

  let kk = index; //tension < 0.5 ? -1 : index
  if (kk >= n - 1) {
    kk = n - 2;
  }

  let u = creartU(points, kk, n, xStep)

  let p, q;

  s[0] = Math.abs(u[3] - u[2])
  s[1] = Math.abs(u[0] - u[1])
  if(!s[0] && !s[1]){
    p = (u[1] + u[2]) / 2
  }else{
    p = (s[0] * u[1] + s[1] * u[2]) / (s[0] + s[1])
  }

  s[0] = Math.abs(u[3] - u[4])
  s[1] = Math.abs(u[2] - u[1])
  if(!s[0] && !s[1]){
    q = (u[2] + u[3]) / 2
  }else{
    q = (s[0] * u[2] + s[1] * u[3]) / (s[0] + s[1])
  }

  s[0] = points[kk]
  s[1] = p
  s[3] = xStep
  s[2] = (3 * u[2] - 2 * p - q) / s[3]
  s[3] = (p + q - 2 * u[2]) / (s[3] * s[3])

  p = t - (kk * xStep)
  s[4] = s[0] + s[1] * p + s[2] * p * p + s[3] * p * p * p

  return s[4]
}

function creartU(points, kk, n, xStep){
  let u = []
  u[2] = (points[kk + 1] - points[kk]) / xStep

  //计算u[1],u[3]
  if(kk - 1 >= 0){
    u[1] = (points[kk] - points[kk - 1]) / xStep
  }
  if(kk + 2 <= n - 1){
    u[3] = (points[kk + 2] - points[kk + 1]) / xStep
  }

  if(kk - 1 < 0){
    u[1] = 2 * u[2] - u[3];
  }
  if(kk + 2 > n - 1){
    u[3] = 2 * u[2] - u[1];
  }
  
  //计算u[0],u[4]
  if(kk - 2 >= 0){
    u[0] = (points[kk - 1] - points[kk - 2]) / xStep
  }else{
    u[0] = 2 * u[1] - u[2];
  }

  if(kk + 3 <= n - 1){
    u[4] = (points[kk + 3] - points[kk + 2]) / xStep
  }else{
    u[4] = 2 * u[3] - u[2];
  }

  return u
}
function creartU2(points, kk, n, xStep){
  let u = []
  u[2] = (points[kk + 1] - points[kk]) / xStep

  if(n == 3){
    if(kk == 0){
      u[3] = (points[kk + 2] - points[kk + 1]) / xStep
      u[1] = 2 * u[2] - u[3];
    }else{
      u[1] = (points[1] - points[0]) / xStep
      u[3] = 2 * u[2] - u[1];
    }
    u[0] = 2 * u[1] - u[2];
    u[4] = 2 * u[3] - u[2];
  }else{
    if(kk <= 1){
      u[3] = (points[kk + 2] - points[kk + 1]) / xStep
      if(kk == 1){
        u[1] = (points[kk] - points[kk - 1]) / xStep
        u[0] = 2 * u[1] - u[2];
        if(n == 4){
          u[4] = 2 * u[3] - u[2];
        }else{
          u[4] = (points[kk + 3] - points[kk + 2]) / xStep
        }
      }else{
        u[1] = 2 * u[2] - u[3];
        u[0] = 2 * u[1] - u[2];
        u[4] = (points[kk + 3] - points[kk + 2]) / xStep
      }
    }else if(kk > (n - 3)){
      u[1] = (points[kk] - points[kk - 1]) / xStep
      if(kk == (n - 3)){
        //u[3] = (points[n - 1] - points[n - 2]) / xStep
        u[3] = (points[kk + 2] - points[kk + 1]) / xStep
        u[4] = 2 * u[3] - u[2];
        if(n == 4){
          u[0] = 2 * u[1] - u[2];
        }else{
          u[0] = (points[kk - 1] - points[kk - 2]) / xStep
        }
      }else{
        u[3] = 2 * u[2] - u[1];
        u[4] = 2 * u[3] - u[2];
        u[0] = (points[kk - 1] - points[kk - 2]) / xStep
      }
    }else{
      u[0] = (points[kk - 1] - points[kk - 2]) / xStep
      u[1] = (points[kk] - points[kk - 1]) / xStep
      u[3] = (points[kk + 2] - points[kk + 1]) / xStep
      u[4] = (points[kk + 3] - points[kk + 2]) / xStep
    }
  }

  return u
}