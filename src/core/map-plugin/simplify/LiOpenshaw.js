'use strict';

/* 
 * Li-Openshaw线简化算法的实现（Li&Openshaw 1993）。
 * Li-Openshaw线简化算法是一种基于客观综合自然规律的自适应线状要素综合算法，它主要依赖比例尺来简化曲线
 * 对于一种固定分辨率的显示，随着比例尺变小，一个大的多边形会变成一个小多边形
 * 可以用像素来理解，正常像素是1*1的网格区域，当放大它时，它可能占据5*5的网格区域
 * 该算法有三种实现方式，分别是光栅模式、矢量模式、矢量栅格混合模式
 * 
 * 矢量模式的算法过程如下：
 * 1、以某一点A为圆心，做圆，交线段于点C
 * 2、取AC中点为选取点，从点C开始重复，直至曲线末
 * 这种方法借助于滑动圆，使滑动圆在原始曲线上滑动，通过对曲线上的节点重采样，得到简化后的采样点
 * 控制圆的大小获取不同尺度下的简化效果，可以有效的进行线要素的多尺度的简化
 * 但没有考虑曲线上局部极大值点或圆与曲线的多个节点相交导致的异常情况。
 * 
 * 矢量栅格混合模式的算法过程如下：
 * 1、首先确定最小可见尺寸svs的宽度，根据该宽度将区域划分为一个个栅格
 * 2、收集每个光栅单元内落入的顶点，然后沿着直线排序，落在一个单元格内的所有顶点被折叠为一个顶点
 * 有许多不同的方法可以在单元格内进行广义点选择，但是Li建议使用线段进入单元格的点和它离开单元格的点之间的中点
 * （优化方向：进出栅格的点需要是连续的，不连续的位于同一栅格的顶点不应该集体取样）
 * 
 * 优化：
 * 1、基于重心算法对Li-Openshaw算法进行改进
 * 这种方法在实现和简捷性方面都取得了较好的效果，曲线光滑程度较为理想。
 * 改进Li-Openshaw算法，通过局部极大值点识别弯曲并对弯曲进行细分用以简化，
 * 同时依据构造曲线节点顺序判断相交的多个节点中初次出现的节点从而避免异常，解决了Li-Openshaw算法中失真和异常。
 * 
 * 2、Raposo在基于自然原则的Li-Openshaw简化算法基础上，在Nyquist-shannon采样理论的控制下，使用网格简化，生成六边形来完成矢量数据简化
 * 网格简化是一系列旨在减少二维或三维图形的几何细节的方法。与该算法相关的概念是顶点聚类
 * 顶点聚类是最简单的简化技术之一，它是基于一个粗略的顶点量化，通过施加一个均匀的、轴对齐的网格并聚类落在同一网格单元中的所有顶点来获得。
 * 网格的大小定义了将落在其中的顶点的数量，从而定义了简化的程度。该方法的下一个任务是在每个网格中选择一个顶点来表示所有其他顶点。
 * Rossignac和Borrel(1993)发现，选择离物体包围盒中心最远的顶点会得到最好的结果，这可能是因为这会抵消方法必须收缩三维流形的趋势
 * Rossignac继续建议，使用计算成本更高的方法获得的顶点可以获得更好的结果，例如比较顶点的权重，以反映从随机视角看顶点是物体轮廓的一部分的可能性。
 * 
 * 量化是采样几何形状的函数。大量关于模式分析的文献研究了平面的三种可能的规则镶嵌（三角形、矩形和六边形），熟悉的方形像素光栅数据模型可能是最知名的实现。
 * 三角形很少被考虑用于此目的，因为在该几何学中存在固有的定向可变性，使得跨像素的测量比矩形和六边形镶嵌的测量更复杂
 * 与基于四边形的简化方法相比，六角形聚类算法保持了要素更多的形态特征，适用于制图线的简化但预处理时间较长。
 * 
 * 绝大多数文献表明，六边形采样网格比正方形网格执行得更有效，误差更小，并且具有更有意义的单元间连通性
 * 均匀笛卡尔坐标可以很容易地对正方形像素进行索引，此外，早期的设备是用正方形网格设计和提供的，这都使得正方形像素数据模型在使用规则网格的实践中占主导地位
 * 单元之间的连通性是为什么六边形常常被认为比正方形更适合于对平面信号进行采样的最令人信服的原因之一。它和它的邻域之间的空间关系总是一致的
 * 
 * 3、结合Douglas-Peucker算法和Li-Openshaw算法提出一种顾及空间关系的线简化方法，
 * 通过对建立的全局简化方法的使用有效地降低了曲线的复杂度，且顾及了线要素整体的空间关系。
*/

export default function simplify(line, option) {
  let n = line.length
  if(n < 5)return line

  let radius = option.radius, method1 = option.method1

  let currentIndex = 1;
  let prevCell = line[0]; //圆心
  let current = prevCell; // line[i - 1]
  let points = [prevCell]
  
  let mind, d1, d2, maxd, point, mappoints = [prevCell]
  for (let i = currentIndex; i < n; i++) {
    // 直线到圆心的最短距离
    mind = pointToSegmentDist(prevCell, current, line[i])
    d1 = dist2d(prevCell, current)
    d2 = dist2d(prevCell, line[i])
    maxd = Math.max(d1, d2)
    if(maxd >= radius && mind.dist <= radius){
      //有交点
      if(d1 == radius){
        point = current
        i--
      }else if(d2 == radius){
        point = line[i]
      }else{
        //交点在线段中间
        point = getPointByDist(prevCell, current, line[i], radius) || current
        i--
      }
      mappoints.push(point)

      points.push(centroid(mappoints))
      mappoints.length = 0

      prevCell = current = point //新的圆心
    }else{
      current = line[i]
      method1 && mappoints.push(current)
    }
  }

  points.push(line[n - 1])

  return points
}

// ==========
/* 
 * 已知三角形ABC三个顶点坐标(P1, P2, P3)，底边BC上有一点D，且AD长度r已知，求D点坐标
 * BC的长度为d2，设点D到B点的比例为k，则D点坐标为
 * x = (x3 - x2) * k + x2
 * y = (y3 - y2) * k + y2
 * 根据AD距离得出公式：(x1 - x)² + (y1 - y)² = r² 
 * 代入x,y 得：((y3 - y2)² + (x3 - x2)²) * k² + (2 * (x3 - x2) * (x2 - x1) + 2(y3 - y2) * (y2 - y1)) * k + (x1² + x2² + y1² + y2² - 2 * x1 * x2 - 2 * y1 * y2 - r²) = 0
 * 一元二次方程的解得出k：a * x² + b * x + c = 0  ==> X = (-b ± (b² - 4ac) ^ 1/2) / 2a
*/
function getPointByDist(p1, p2, p3, r){
  if(equals(p2, p3)){
    return p2
  }

  let x1 = p1[0], x2 = p2[0], x3 = p3[0]
  let y1 = p1[1], y2 = p2[1], y3 = p3[1]
  let a = (y3 - y2) ** 2 + (x3 - x2) ** 2
  let b = 2 * (x3 - x2) * (x2 - x1) + 2 * (y3 - y2) * (y2 - y1)
  let c = x1 ** 2 + x2 ** 2 + y1 ** 2 + y2 ** 2 - 2 * x1 * x2 - 2 * y1 * y2 - r ** 2

  let z = b ** 2 - 4 * a * c
  if(z < 0){
    return null
  }
  /* if(z == 0){
    let k = -b / (2 * a)
    let x = (x3 - x2) * k + x2
    let y = (y3 - y2) * k + y2
    return [x, y]
  } */

  let k1 = (-b + Math.sqrt(z)) / (2 * a)
  let k2 = (-b - Math.sqrt(z)) / (2 * a)
  let kk = Math.min(k1 < 0 ? Infinity : k1, k2 < 0 ? Infinity : k2)
  if(kk > 1){
    return null
  }
  let x = (x3 - x2) * kk + x2
  let y = (y3 - y2) * kk + y2
  return [x, y]
}

/* 
* 点P到线段AB的最短距离
* 使用矢量算法，计算线AP在线段AB方向上的投影，当需要计算的数据量很大时，这种方式优势明显
* 特殊情况如点在线段上、点在端点、点在线段延长线上等等的情况全部适用于此公式，只是作为特殊情况出现，无需另作讨论。这也是矢量算法思想的优势所在。
* 函数返回值：point 投影坐标  dist 点P到投影距离  type 垂足位置，不为0表示垂足在线段外
*/
function pointToSegmentDist(point, point1, point2){
  let x = point[0], x1 = point1[0], x2 = point2[0]
  let y = point[1], y1 = point1[1], y2 = point2[1]

  //线段AB 为一个点
  if(x1 == x2 && y1 == y2) return {
    type: 0,
    point: point1,
    dist: 0
  }

  let cross = (x2 - x1) * (x - x1) + (y2 - y1) * (y - y1);
  //let r = cross / d2
  //r < 0 点P的垂足在线段AB外，且点P距离线段AB最近的点为A
  //r = 0 点P的垂足和点P距离线段AB最近的点为A
  if (cross <= 0) return {
    type: 1,
    point: point1,
    dist: Math.sqrt((x - x1) * (x - x1) + (y - y1) * (y - y1))
  };
    
  let d2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
  //r > 1 点P的垂足在线段AB外，且点P距离线段AB最近的点为B
  //r = 1 点P的垂足和点P距离线段AB最近的点为B
  if (cross >= d2) return {
    type: 2,
    point: point2,
    dist: Math.sqrt((x - x2) * (x - x2) + (y - y2) * (y - y2))
  };
    
  let r = cross / d2;
  let px = x1 + (x2 - x1) * r;
  let py = y1 + (y2 - y1) * r;
  return {
    type: 0,
    point: [px, py],
    dist: Math.sqrt((x - px) * (x - px) + (py - y) * (py - y))
  };
}
//pointToSegmentDist([1, 3], [0, 1], [3, 1]); 
//{ dist: 2, point: [1, 1], type: 0 }

// 点到点的距离
function dist2d(coord1, coord2) {
  let dx = coord1[0] - coord2[0];
  let dy = coord1[1] - coord2[1];
  return Math.sqrt(dx * dx + dy * dy)
}

//判断两个点集是否相等
function equals(coord1, coord2) {
  let equal = true;
  for (let i = coord1.length - 1; i >= 0; --i){
    if (coord1[i] != coord2[i]) {
      equal = false;
      break
    }
  }
  return equal
}

// 获取多边形质心
//获取一个或多个特征并使用所有顶点的平均值计算质心。
//这减少了在计算一组多边形的质心时小岛和伪影的影响。
function centroid(coords) {
  let xSum = 0, ySum = 0, len = 0;
  coords.forEach(coord => {
    xSum += coord[0];
    ySum += coord[1];
    len++;
  })

  return [xSum / len, ySum / len];
}