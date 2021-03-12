//道格拉斯 点抽稀
/* 
保留关键点（道格拉斯-普克）算法 ：容差表示每个折点与新创建的线之间的最大允许垂直距离。
POINT_REMOVE — 保留构成线的基本形状的关键点，而移除所有其他点（道格拉斯-普克）。此为默认设置。

coors = Douglas_Reduction(coors, intensity);
intensity：此值越大抽稀的越狠，默认0.05
*/

function Douglas_Reduction(originPoint, tolerance){
  var num = 2 * originPoint.length;
  var rtn = new Array(num)
  var rtnlen = [];
  DouglasPeuckerReduction_Loop_General_DoubleList(originPoint, 0, originPoint.length - 1, rtn, rtnlen, tolerance);
  return rtn.slice(0, rtnlen[0])
}

function DouglasPeuckerReduction_Loop_General_DoubleList(originPoint, start_indx, end_indx, rtn, rtnlen, tolerance){
  var num = (end_indx - start_indx) + 1;
  if(HeadTailSame(originPoint)){
    var num2;
    if (num <= 4){
      for (num2 = start_indx; num2 <= end_indx; num2++){
        rtn[num2 - start_indx] = originPoint[num2].slice()
        rtnlen[0] = num;
      }
    }else{
      var num3 = (start_indx + end_indx) / 2;
      noName(Math.floor(num3), originPoint, start_indx, end_indx, rtn, rtnlen, tolerance)
    }
  }else{
    DouglasPeuckerReduction(originPoint, start_indx, end_indx, rtn, rtnlen, tolerance);
  }
}

function DouglasPeuckerReduction(originPoint, start_indx, end_indx, rtn, rtnlen, tolerance){
  var num;
  var num2 = (end_indx - start_indx) + 1;
  var numArray = new Array(end_indx + 20);
  var numArray2 = new Array(3);
  var numArray3 = new Array(3);
  if (num2 <= 2){
    for (num = start_indx; num <= end_indx; num++){
      rtn[num - start_indx] = originPoint[num].slice()
    }
    rtnlen[0] = num2;
    return num2;
  }
  numArray2[0] = originPoint[start_indx][0];
  numArray3[0] = originPoint[start_indx][1];
  numArray2[1] = originPoint[end_indx][0];
  numArray3[1] = originPoint[end_indx][1];
  for (num = start_indx + 1; num <= (end_indx - 1); num++){
    numArray2[2] = originPoint[num][0];
    numArray3[2] = originPoint[num][1];
    numArray[num] = PerpendicularDistance_Point_To_Line(numArray2, numArray3);
  }
  var num3 = numArray[start_indx + 1];
  var num4 = start_indx + 1;
  for (num = start_indx + 1; num <= (end_indx - 1); num++){
    if (num3 < numArray[num]){
      num3 = numArray[num];
      num4 = num;
    }
  }
  if (num3 <= tolerance){
    rtn[0] = originPoint[start_indx].slice()
    rtn[1] = originPoint[end_indx].slice()
    rtnlen[0] = 2;
    return rtnlen[0];
  }
  noName(num4, originPoint, start_indx, end_indx, rtn, rtnlen, tolerance)
  return rtnlen[0];
}

function noName(num, originPoint, start_indx, end_indx, rtn, rtnlen, tolerance){
  var num2;
  var num4 = (num - start_indx) + 10;
  var num5 = (end_indx - num) + 10;
  var numArray = new Array(num4);
  var numArray2 = new Array(num4);
  var numArray3 = new Array(1);
  var numArray4 = new Array(num5);
  var numArray5 = new Array(num5);
  var numArray6 = new Array(1);
  DouglasPeuckerReduction(originPoint, start_indx, num, numArray, numArray2, numArray3, tolerance);
  DouglasPeuckerReduction(originPoint, num, end_indx, numArray4, numArray5, numArray6, tolerance);
  for (num2 = 0; num2 < numArray3[0]; num2++){
    rtn[num2] = [numArray[num2], numArray2[num2]]
  }
  if (numArray6[0] >= 2){
    for (num2 = 1; num2 < numArray6[0]; num2++){
      rtn[(numArray3[0] + num2) - 1] = [numArray4[num2], numArray5[num2]]
    }
    rtnlen[0] = (numArray3[0] + numArray6[0]) - 1;
  }else{
    rtnlen[0] = numArray3[0];
  }
}

function PerpendicularDistance_Point_To_Line(x1, y1){
  var num = Math.abs(area_of_polygon(x1.length, x1, y1));
  var num2 = Math.sqrt(((x1[0] - x1[1]) * (x1[0] - x1[1])) + ((y1[0] - y1[1]) * (y1[0] - y1[1])));
  return ((num + num) / num2);
}

function area_of_polygon(vcount, x, y){
  if (vcount < 3){
    return 0.0;
  }
  var num2 = y[0] * (x[vcount - 1] - x[1]);
  for (var i = 1; i < vcount; i++){
    num2 += y[i] * (x[i - 1] - x[(i + 1) % vcount]);
  }
  return Math.abs(num2 / 2.0);
}
 
function HeadTailSame(originPoint){
  var num = originPoint.length - 1;
  return originPoint[0][0] == originPoint[num][0] && originPoint[0][1] == originPoint[num][1]
}

export default Douglas_Reduction