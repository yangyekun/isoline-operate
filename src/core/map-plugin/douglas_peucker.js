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

  var firstPoint = 0;
  var lastPoint = points.length - 1;
  //Add the first and last index to the keepers
  var pointIndexsToKeep = [firstPoint, lastPoint];

  //The first and the last point cannot be the same
  while (HeadTailSame(points, firstPoint, lastPoint)){
    //console.log(points, lastPoint)
    lastPoint--;
  }

  DouglasPeuckerReduction(points, firstPoint, lastPoint, opt.tolerance, pointIndexsToKeep);

  var returnPoints = pointIndexsToKeep.sort(function(a,b){return a - b}).map(function(item){
    return points[item]
  })

  //console.log(returnPoints)
  //console.log(points.length + '--->' + returnPoints.length)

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

/*
 *  将要保留的点添加到pointIndexsToKeep中
 */
function DouglasPeuckerReduction(points, firstPoint, lastPoint, tolerance, pointIndexsToKeep){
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
  return (originPoint[num][0] == originPoint[num2][0]) && (originPoint[num][1] == originPoint[num2][1])
}

export default DouglasPeucker