'use strict';

import {pointInPolygon3, judge} from './drawDataToMap'
import { equals } from './math';

export function getIntersectData(polygon1, polygon2){
  let flag = judge(polygon1, polygon2)
  console.log(flag)
  switch(flag){
    case 0:
      return [];
    case 1:
      return [polygon2];
    case 2:
      return [polygon1]
  }

  let polygonItem = {
    coors: polygon1
  };
  splitPolygon(polygonItem, polygon2)

  let newPolygons = getChildrenPolygons(polygonItem.children || [])
  return newPolygons.filter(coors => {
    return coors.every(point => {
      return pointInPolygon3(point, polygon2)
    })
  })
}

function getChildrenPolygons(polygons){
  let result = []

  polygons.forEach(item => {
    if(item.children){
      result = result.concat( getChildrenPolygons(item.children) )
    }else{
      result.push(item.coors)
    }
  });
  
  return result
}


//切割面
function splitPolygon(polygonItem, lineCoors){
  if(polygonItem.children && polygonItem.children.length){
    return polygonItem.children.forEach(polygon => {
      splitPolygon(polygon, lineCoors)
    });
  }

  lineCoors = lineCoors.slice();
  let points = lineIntersect(lineCoors, polygonItem.coors, 2)
  //console.log('points', points)
  if(points.length >= 2){
    //判断线的开始点在面内还是面外，以判断哪两个点练成的线在面外，舍弃在外面的
    let startOut = pointInPolygon3(lineCoors[0], polygonItem.coors)
    let point1Out = pointInPolygon3(lineCoors[points[0].index1], polygonItem.coors)
    if(startOut && !point1Out){
      if(equals(lineCoors[0], lineCoors[lineCoors.length - 1])){//是闭合线
        let sl = lineCoors.slice(0, points[0].index1 + 1)
        lineCoors = lineCoors.slice(points[0].index1).concat(sl);
      }else{
        lineCoors = lineCoors.slice(points[0].index1);
      }
      return splitPolygon(polygonItem, lineCoors)
    }

    let newPolygons = splitPolygonByLine(polygonItem, lineCoors, points);
    //console.log('newPolygons', newPolygons)
    if(newPolygons.length >= 2){
      polygonItem.children = newPolygons

      lineCoors = lineCoors.slice(points[1].index1)
      newPolygons.forEach(polygon => {
        splitPolygon(polygon, lineCoors)
      })
    }
  }
}

function splitPolygonByLine(polygonItem, lineCoors, points){
  let result = [];

  //lineCoors = lineCoors.slice()
  let polygonCoors = polygonItem.coors
  
  let startIndex = 0, endIndex = 0, lineIndex = 0

  points.sort((a,b)=>a.index1 - b.index1)
  
  points.reduce((prePoint, point, index) => {
    startIndex = prePoint.index1
    endIndex = point.index1

    let line;
    if(endIndex == startIndex){
      //return point
      line = [prePoint.coors, point.coors]
    }else{
      line = lineCoors.slice(startIndex, endIndex)
      line.unshift(prePoint.coors)
      line.push(point.coors)
    };

    lineIndex = endIndex

    let p1, p2 = polygonCoors.slice();
    if(prePoint.index2 > point.index2){
      startIndex = point.index2
      endIndex = prePoint.index2

      p1 = polygonCoors.slice(startIndex, endIndex)
      p1 = p1.concat(line)
      p1.push(p1[0])

      line.reverse()
      p2 = p2.slice(0, startIndex).concat(line).concat( p2.slice(endIndex) )
    }else if(prePoint.index2 < point.index2){
      startIndex = prePoint.index2
      endIndex = point.index2

      p2 = p2.slice(0, startIndex).concat(line).concat( p2.slice(endIndex) )

      line.reverse()
      p1 = polygonCoors.slice(startIndex, endIndex)
      p1 = p1.concat(line)
      p1.push(p1[0])
    }else{
      //startIndex = endIndex = prePoint.index1
      p1 = line.slice()

      let pc = polygonItem.coors[point.index2 - 1]
      if(tools.getDistance(prePoint.coors, pc) > tools.getDistance(point.coors, pc)){
        line.reverse()
      }

      p2.splice(point.index2, 0, ...line)
    }

    result.push({
      coors: p1,
      //geometry: new ol.geom.Polygon([p1])
    },{
      coors: p2,
      //geometry: new ol.geom.Polygon([p2])
    })

    return point
  })

  return result
}


function bbox(coords) {
  var x1 = coords[0][0];
  var y1 = coords[0][1];
  var x2 = coords[1][0];
  var y2 = coords[1][1];
  var maxX = x1 > x2 ? x1 : x2
  var minX = x1 < x2 ? x1 : x2
  var maxY = y1 > y2 ? y1 : y2
  var minY = y1 < y2 ? y1 : y2
  return {maxX, minX, maxY, minY};
}

//判断 a 与 b 是否有交集
function isIntersects(a, b) {
  return b.minX <= a.maxX &&
    b.minY <= a.maxY &&
    b.maxX >= a.minX &&
    b.maxY >= a.minY;
}


/**
 * Find a point that intersects LineStrings with two coordinates each
 * 找到一个点，该点与每个线串有两个坐标相交
 */
export function intersects(coords1, coords2) {
  if (coords1.length !== 2) {
    throw new Error("<intersects> line1 must only contain 2 coordinates");
  }
  if (coords2.length !== 2) {
    throw new Error("<intersects> line2 must only contain 2 coordinates");
  }
  const x1 = coords1[0][0];
  const y1 = coords1[0][1];
  const x2 = coords1[1][0];
  const y2 = coords1[1][1];
  const x3 = coords2[0][0];
  const y3 = coords2[0][1];
  const x4 = coords2[1][0];
  const y4 = coords2[1][1];
  //斜率交叉相乘 k1 = (y4 - y3) / (x4 - x3) ... k2 = (y2 - y1) / (x2 - x1)
  //k1 k2 同乘 (x4 - x3) * (x2 - x1) 得到denom
  const denom = ((y4 - y3) * (x2 - x1)) - ((x4 - x3) * (y2 - y1)); 
  const numeA = ((x4 - x3) * (y1 - y3)) - ((y4 - y3) * (x1 - x3));
  const numeB = ((x2 - x1) * (y1 - y3)) - ((y2 - y1) * (x1 - x3));

  if (denom === 0) { //斜率一样，平行线
    /* if (numeA === 0 && numeB === 0) {//两条线重合
      return null;
    } */
    return null;
  }

  const uA = numeA / denom;
  const uB = numeB / denom;

  if (uA >= 0 && uA <= 1 && uB >= 0 && uB <= 1) {
    const x = x1 + (uA * (x2 - x1));
    const y = y1 + (uA * (y2 - y1));
    //const xb = x3 + (uB * (x4 - x3));
    //const yb = y3 + (uB * (y4 - y3));
    return [x, y];
  }
  return null;
}

export function lineIntersect(line1, line2, count){
  var result = []
	for(var i = 1; i < line1.length; i++){
    var coords1 = [line1[i-1], line1[i]]
    var bbox1 = bbox(coords1)
		for(var j = 1; j < line2.length; j++){
      var coords2 = [line2[j-1], line2[j]]
      var bbox2 = bbox(coords2)
      if(isIntersects(bbox1, bbox2)){
        var p = intersects(coords1, coords2)
        if(p){
          result.push({index1: i, index2: j, coors: p})
          if(count && (result.length >= count)){
            return result
          }
        }
      }
		}
  }
	return result
}