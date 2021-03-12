'use strict';

/* 
 * Li-Openshaw六边形细分线简化算法的实现（Raposo 2010）。
 * Li-Openshaw矢量栅格算法的变种，使用六边形细分代替网格。文中的所有方案都得到了实现。注意，它使用scale作为参数。
 * https://github.com/IGNF/CartAGen/blob/master/cartagen-core/src/main/java/fr/ign/cogit/cartagen/algorithms/polygon/RaposoSimplification.java
*/

/**
 * Implementation of the hexagonal tessellation line simplification algorithm
 * from (Raposo 2010). It's the same principle as Li-Openshaw algorithm but with
 * hexagonal tessellation instead of a grid. All options from the paper are
 * implemented. Be careful, it uses the scale as parameter.
 * @author GTouya
 * 
 */
export default function simplify(line, option) {
  let n = line.length
  if(n < 5)return line

  // compute the hexagonal tessellation for this line first, the width of a cell that depends on the options of the algorithm.
  // 首先计算这条线的六边形细分，即单元格的宽度，它取决于算法的选项。
  // the envelope of the line is computed to delimit the tessallation.
  // 计算线的包络线以限定细分。
  let envelope = new Envelope(line)
  let tess = new HexagonalTessellation(envelope, option.cellSize);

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

//========
//六边形单元格
class HexagonalCell{
  constructor(tessellation, row, column, center, width){
    this.tessellation = tessellation;
    this.row = row;
    this.column = column;
    this.center = center;
    this.segSize = width / 2;
    this.width = width;
    this.radius = Math.sqrt(3) / 2 * width;
    this.geom = this.buildHexagon()
  }
  buildHexagon(){
    let center = this.center, dist = this.segSize, angle = 60

    let ox, oy, points = []
    for(let i = 0; i < 6; i++){
      ox = dist * Math.cos(i * angle * Math.PI / 180)
      oy = dist * Math.sin(i * angle * Math.PI / 180)
      points.push([center[0] + ox, center[1] + oy])
    }
    points.push(points[0])

    return points
  }
  /* 
  * 判断点是否在多边形内
  * openlayers中的方法
  */
  pointInPolygon3(point) {
    let polygon = this.geom
    let x = point[0], y = point[1]
    let wn = 0;
    let x1 = polygon[0][0];
    let y1 = polygon[0][1];
    for (let i = 0; i < polygon.length; i++) {
      let x2 = polygon[i][0];
      let y2 = polygon[i][1];
      if (y1 <= y) {
        if (y2 > y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) > 0){
          wn++;
        }
      } else if (y2 <= y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) < 0){
        wn--;
      }
      x1 = x2;
      y1 = y2
    }
    return wn !== 0
  }
}

// ========
class HexagonalTessellation{
  constructor(envelope, width){
    this.envelope = envelope;
    this.width = width;
    this.corner = [envelope._minx, envelope._maxy] //左上角开始
    this.computeRowColNb();
    this.computeCells();
  }
  computeRowColNb() {
    let wcolSize = this.width * 3 / 4;
    this.colNb = Math.round(this.envelope.width() / wcolSize) + 1;
    let hcolsize = this.width * Math.sqrt(3) / 4
    this.rowNb = Math.round(this.envelope.height() / hcolsize) + 1;
  }
  //Compute the cells of the tessellation and put a default value to all cells.
  computeCells() {
    let cells = [], cell;
    for (let i = 1; i <= this.rowNb; i++) {
      for (let j = 1; j <= this.colNb; j++) {
        if (this.isEven(i) && (!this.isEven(j)))
          continue;
        if (!this.isEven(i) && this.isEven(j))
          continue;
        // compute the center for cell (i,j)
        let xCenter = this.corner[0] + (3 * this.width * (j - 1) / 4);
        let yCenter = this.corner[1] - (Math.sqrt(3) * this.width * (i - 1) / 4);
        
        cell = new HexagonalCell(this, i, j, [xCenter, yCenter], this.width)
        cells.push(cell)
      }
    }

    this.cells = cells
  }
  isEven(number){
    let rest = number % 2;
    if (rest == 0)
      return true;
    return false;
  }
  getContainingCell(point) {
    if (!this.envelope.contains(point))
      return [];

    // get the features containing the point
    let cells = this.cells
    for(let i = 0, n = cells.length; i < n; i++){
      if(cells[i].pointInPolygon3(point)){
        return cells[i].center
      }
    }

    return [];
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