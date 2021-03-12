//道格拉斯 点抽稀
/* 
保留关键点（道格拉斯-普克）算法 ：容差表示每个折点与新创建的线之间的最大允许垂直距离。
POINT_REMOVE — 保留构成线的基本形状的关键点，而移除所有其他点（道格拉斯-普克）。此为默认设置。

coors = Douglas_Reduction(coors, intensity);
intensity：此值越大抽稀的越狠，默认0.05
*/

function DouglasPeucker(points, opt, count){
  //tolerance, max, min
  opt = opt || {}
  count = count || 0
  //if(points.length <= 4) return points;
  if(points.length <= opt.max && points.length >= opt.min) return points;

  //获取极值，根据极值切割线段，再进行抽稀
  let extend = getExtend(points);
  let firstPoint = 0;
  let pointIndexs = []
  
  //The first and the last point cannot be the same
  /* if (HeadTailSame(points, firstPoint, lastPoint)){
    lastPoint--;
  } */

  function getIndexs(lastPoint){
    if(firstPoint == lastPoint){
      //pointIndexs.push(firstPoint)
      return
    }
    var pointIndexsToKeep = [firstPoint, lastPoint];
    //core(points, firstPoint, lastPoint, tolerance, pointIndexsToKeep, maxLeng, count)
    DouglasPeuckerReduction(points, firstPoint, lastPoint, opt.tolerance, pointIndexsToKeep);
    pointIndexsToKeep.sort(function(a,b){return a - b})

    pointIndexs.pop();
    pointIndexs = pointIndexs.concat(pointIndexsToKeep)
    firstPoint = lastPoint
  }

  extend.forEach(getIndexs);
  getIndexs(points.length - 1);

  var returnPoints = pointIndexs.map(function(item){
    return points[item]
  })

  //console.log(returnPoints)

  if(opt.max && returnPoints.length >= opt.max && count < 10){
    opt.tolerance *= 2
    return DouglasPeucker(returnPoints, opt, count + 1)
  }

  if(opt.min && returnPoints.length <= opt.min && count < 10){
    opt.tolerance /= 2
    return DouglasPeucker(points, opt, count + 1)
  }

  return returnPoints;
}

function getExtend(points){
  let p = points[0]
  let minx = {
    value: p[0],
    index: 0
  }, maxx = {
    value: p[0],
    index: 0
  }, miny = {
    value: p[1],
    index: 0
  }, maxy = {
    value: p[0],
    index: 0
  }
  points.forEach((point, index) => {
    if(point[0] < minx.value){
      minx.value = point[0]
      minx.index = index
    }
    if(point[0] > maxx.value){
      maxx.value = point[0]
      maxx.index = index
    }

    if(point[1] < miny.value){
      miny.value = point[1]
      miny.index = index
    }
    if(point[1] > maxy.value){
      maxy.value = point[1]
      maxy.index = index
    }
  });

  let extend = [minx.index, maxx.index, miny.index, maxy.index];

  let result = [];
  extend.forEach(i => {
    if(result.indexOf(i) == -1){
      result.push(i)
    }
  })

  result.sort((a, b) => a - b);
  return result
}

/*
 *  将要保留的点添加到pointIndexsToKeep中
 */
function DouglasPeuckerReduction2(points, firstPoint, lastPoint, tolerance, pointIndexsToKeep){
  var maxDistance = 0;
  var indexFarthest = 0;
    
  for (var index = firstPoint; index < lastPoint; index++){
    var distance = PerpendicularDistance(points[firstPoint], points[lastPoint], points[index]);
    if (distance > maxDistance){
      maxDistance = distance;
      indexFarthest = index;
    }
  }

  if (maxDistance > tolerance && indexFarthest != 0){
    //Add the largest point that exceeds the tolerance
    pointIndexsToKeep.push(indexFarthest);
    DouglasPeuckerReduction(points, firstPoint, indexFarthest, tolerance, pointIndexsToKeep);
    DouglasPeuckerReduction(points, indexFarthest, lastPoint, tolerance, pointIndexsToKeep);
  }
}
function DouglasPeuckerReduction(points, firstPoint, lastPoint, tolerance, pointIndexsToKeep){
  var indexFarthest = firstPoint, index = 0;
  while(indexFarthest < lastPoint - 1){
    for (index = indexFarthest + 1; index < lastPoint; index++){
      var distance = PerpendicularDistance(points[indexFarthest], points[index + 1], points[index]);
      if (distance > tolerance){
        pointIndexsToKeep.push(index)
        break;
      }
    }

    indexFarthest = index
  }
}

/*
 *  计算点到直线的距离
 */
function PerpendicularDistance(Point1, Point2, Point){
  //Area = |(1/2)(x1y2 + x2y3 + x3y1 - x2y1 - x3y2 - x1y3)|   *Area of triangle
  //Base = v((x1-x2)2+(x1-x2)2)                               *Base of Triangle*
  //Area = .5*Base*H                                          *Solve for height
  //Height = Area/.5/Base

  var area = Math.abs(0.5 * (Point1[0] * Point2[1] + Point2[0] * Point[1] + Point[0] * Point1[1] - Point2[0] * Point1[1] - Point[0] * Point2[1] - Point1[0] * Point[1]));
  var bottom = Math.sqrt(Math.pow(Point1[0] - Point2[0], 2) + Math.pow(Point1[1] - Point2[1], 2));
  var height = area / bottom * 2;

  return height;
}
 
function HeadTailSame(originPoint, num, num2){
  return originPoint[num][0] == originPoint[num2][0] && originPoint[num][1] == originPoint[num2][1]
}

export default DouglasPeucker