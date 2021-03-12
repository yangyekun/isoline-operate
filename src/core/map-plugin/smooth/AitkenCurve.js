'use strict';
//样条之埃特金(Aitken)逐步插值函数

export default function AitkenCurve(originPoint, option) {
  //分割曲线的数量
  let perseg = option.pointsPerSeg || 5
  let divisions = perseg * (originPoint.length - 1)
  let tension = option.tension || 0.5;
  
  const points = [];
  for (let d = 0; d <= divisions; d++) {
    let t = d / divisions
    let i = d / perseg
    let index = i | 0
    if(i == index){
      points.push(originPoint[i])
      continue
    }

    let point = GetValueAitken(originPoint, t, index, tension)
    if(point){
      //point[0] = (i - index) * (originPoint[index + 1][0] - originPoint[index][0]) + originPoint[index][0]
      points.push(point);
    }
  }

  return points;
}

//全区间埃特金逐步插值
function GetValueAitken(points, t, index, tension){ 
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

  let xStep = 1 / (n - 1);  
  
  // 开始插值
  // i j k: 循环变量
  // l: 二分查找的中间变量
  // m: 定义最大插值点的个数10
  let i, j, k, l, m = 10

  //判断点的个数，少于10个，就把插值点的值赋给m
  if(m > n){
    m = n
  }

  //寻找最接近t的点
  k = index

  //存放线性插值的中间数组，由于最多10个点，所以大小为10
  let mm = [], xx = [], yy = []
  //从中心位置k寻找参加插值的结点
  j = -1; l = 0;
  //该方法挑出中间点的元素，分别是k的左边一个、右边一个
  for (i = 1; i <= m; i++){ 
    k += j * l;
    //如果是左边或者右边没数了，就用这个挑出右边或左边的数
    if ((k < 1) || (k > n)){ 
      l++; 
      j = -j; 
      k += j * l;
    }

    mm[i - 1] = (k - 1) * xStep; 
    xx[i - 1] = points[k - 1][0];
    yy[i - 1] = points[k - 1][1];
    l++; 
    j = -j;
  }

  let eps = 0.000001 * tension * 2
  rx = getZ(xx, m, t, mm, eps)
  ry = getZ(yy, m, t, mm, eps)

  return [rx, ry];
}

//进行艾特肯逐步线性插值                                                                    
/*该插值先计算mm[0],mm[1],得出结果放在pp[1]中
 *接下来计算mm[0],mm[2],得出结果z，并继续计算p[1]和z的值，存放在p[2]中。
 *依次类推
 *p[10]数组中存放的永远是插值的计算的对角线的元素（列出插值表可以看出）
*/
function getZ(pp, m, t, mm, eps){
  let i = 0, z = 0
  do{
    i++; 
    z = pp[i]

    for (let j = 0; j <= i-1; j++){
      //艾特肯逐步线性插值公式
      z = pp[j] + (t - mm[j]) * (pp[j] - z) / (mm[j] - mm[i]);
    }

    pp[i] = z;
  }
  while ((i != m-1) && (Math.abs(pp[i] - pp[i-1]) > eps));

  return z
}