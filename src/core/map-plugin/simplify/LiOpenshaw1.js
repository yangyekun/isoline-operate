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
 * 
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

/* 
 * Li-Openshaw线简化算法的实现（Li&Openshaw 1993）。
 * 一个规则的网格放在给定的线上。网格中一个单元中的所有线顶点仅替换为移除顶点质心处的一个顶点。
 * 因此，网格中单元的大小是或多或少简化单元的参数（小网格单元导致小简化）
 * https://github.com/IGNF/CartAGen/blob/master/cartagen-core/src/main/java/fr/ign/cogit/cartagen/algorithms/polygon/LiOpenshawSimplification.java
*/

/**
 * Triggers the Raposo simplification on the line given as parameter. The
 * options provide the degree of generalisation.
 * 在给定的参数line上触发Raposo简化。这些选项提供了概括的程度。
 * 
 * @param line
 * @return
 */
export default function simplify(line, option) {
  let n = line.length
  if(n < 5)return line

  // the envelope of the line is computed to delimit the tessallation.
  // 计算线的包络线以限定细分。
  let envelope = new Envelope(line)
  let tess = new GridTessellation(envelope, option.cellSize);

  let points = option.continum ? JudingPoint2(line, tess, option) : JudingPoint(line, tess, option)

  // 如果起点和终点不在，则添加起点和终点
  let closed = equals(line[0], line[n - 1])
  if(closed && !equals(points[0], points[points.length - 1])){
    points.push(points[0])
  }
  return points
}


function JudingPoint(line, tess, option){
  let n = line.length
  let mapGridPoints = Object.create(null), pt, containingCell, key
  let points = []
  for (let i = 0; i < n; i++) {
    pt = line[i]
    containingCell = tess.getContainingCell(pt);
    if(!containingCell)continue;
    key = containingCell.join('|')

    if(mapGridPoints[key]){
      mapGridPoints[key].push(pt)
    }else{
      mapGridPoints[key] = [pt]
    }
  }

  let alreadyProcessed = Object.create(null)
  for (let i = 0; i < n; i++) {
    pt = line[i]
    containingCell = tess.getContainingCell(pt);
    if(!containingCell)continue;
    key = containingCell.join('|')

    if(alreadyProcessed[key])continue;
    alreadyProcessed[key] = true

    getCPoint(points, mapGridPoints[key], line, option)
  }

  return points
}
function JudingPoint2(line, tess, option){
  let n = line.length
  let mapGridPoints = [], preCell, pt, containingCell
  let points = []
  for (let i = 0; i < n; i++) {
    pt = line[i]
    containingCell = tess.getContainingCell(pt);
    if(!containingCell)continue;
    if(preCell !== containingCell){
      preCell = containingCell
      if(mapGridPoints.length){
        getCPoint(points, mapGridPoints, line, option)
        mapGridPoints.length = 0
      }
    }else{
      mapGridPoints.push(pt)
    }
  }

  if(mapGridPoints.length){
    getCPoint(points, mapGridPoints, line, option)
    mapGridPoints.length = 0
  }

  return points
}

function getCPoint(points, mapGridPoints, line, option){
  let pt = centroid(mapGridPoints)
  if (!!option.method1){
    pt = getNearestCoord(pt, line).point
  }
  points.push(pt)
}


// =============
// 获取多边形边界范围
function bbox(coords) {
  // x/经度最小值 y/纬度最小值 x/经度最大值 y/纬度最大值
  let res = [Infinity, Infinity, -Infinity, -Infinity];
  coords.forEach(coord => {
    if (res[0] > coord[0]) res[0] = coord[0];
    if (res[2] < coord[0]) res[2] = coord[0];
    if (res[1] > coord[1]) res[1] = coord[1];
    if (res[3] < coord[1]) res[3] = coord[1];
  })
  return res;
}

class Envelope{
  constructor(line){
    let _bbox = bbox(line)
    this._minx = _bbox[0];
    this._maxx = _bbox[2];
    this._miny = _bbox[1];
    this._maxy = _bbox[3];
  }
  width(){
    return this._maxx - this._minx
  }
  height(){
    return this._maxy - this._miny
  }
  centre(){
    return [
      (this._minx + this._maxx) / 2.0, 
      (this._miny + this._maxy) / 2.0
    ]
  }
  contains(point){
    var x = point[0];
    var y = point[1];
    return x >= this._minx && x <= this._maxx && y >= this._miny && y <= this._maxy
  }
}



// ========
class GridTessellation{
  constructor(envelope, width){
    this.envelope = envelope;
    this.width = width;
    this.corner = [envelope._minx, envelope._maxy] //左上角开始
    this.computeRowColNb();
    this.computeCells();
  }
  /**
   * Compute the number of rows and columns, given the envelope of the grid
   * tessellation and the width of a cell.
   */
  computeRowColNb() {
    this.colNb = Math.round(this.envelope.width() / this.width) + 1;
    this.rowNb = Math.round(this.envelope.height() / this.width) + 2;
  }
  //Compute the cells of the tessellation and put a default value to all cells.
  computeCells() {
    let cells = [];
    for (let i = 1; i <= this.rowNb; i++) {
      for (let j = 1; j <= this.colNb; j++) {
        // compute the center for cell (i,j)
        let xCenter = this.corner[0] + (this.width / 2) + (this.width * (j - 1));
        let yCenter = this.corner[1] - (this.width / 2) - (this.width * (i - 1));

        cells.push([xCenter, yCenter])
      }
    }

    this.cells = cells
  }

  
  //Get the cell at a given (row,column) coordinate.
  getCell(row, column) {
    if (row < 0)
      return null;
    if (row >= this.rowNb)
      return null;
    if (column < 0)
      return null;
    if (column >= this.colNb)
      return null;
    return this.cells[row * this.colNb + column];
  }

  getContainingCell(point) {
    if (!this.envelope.contains(point)){
      return null;
    }

    let column = 0;
    for (let i = 1; i < this.colNb; i++) {
      let cell = this.getCell(0, i);
      if (cell[0] > point[0]) {
        column = i - 1;
        break;
      }
    }

    let row = 0;
    for (let j = 1; j < this.rowNb; j++) {
      let cell = this.getCell(j, 0);
      if (cell[1] < point[1]) {
        row = j - 1;
        break;
      }
    }
    return this.getCell(row, column);
  }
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

// 线段上距离点P最近的一个点
function getNearestCoord(point, coords) {
  let d, res = { dist: Infinity }
  for (let i = 0; i < coords.length; i++) {
    d = dist2d(point, coords[i]);
    if (d < res.dist) {
      res.dist = d;
      res.index = i
      res.point = coords[i]
    }
  }
	
	return res.point ? res : null;
}
//getNearestCoord([2.2, 3.1], [[1, 1], [2, 3], [3, 3], [4, 2], [2, 0]])
// {dist: 0.5099019513592785, index: 1, point: [2, 3]}