'use strict';
//维斯瓦林厄姆·怀亚特(Visvalingam-Whyatt)
//保留有效面积 (Visvalingam-Whyatt) 算法，可通过识别每个折点的有效三角形面积来指导移除折点以简化线，同时尽可能多地保留特性。
//容差面积是由三个相邻折点定义的有效三角形的面积。

//FWIW d3.js的创建者Mike Bostock写了一个紧凑的javascript实现这个算法(Visvalingam的算法)。
//Source code: https://bost.ocks.org/mike/simplify/simplify.js
//Demo: https://bost.ocks.org/mike/simplify/

//后自己加入加权计算 weighting
//根据三角形形状进行了加权，三角形越偏离等边三角形，则它的重量越大，被移除的可能性越小
export default function simplify_vw_d3(points, option){
  option = Object.assign({
    minArea: 1,
    count: 0
  }, option)

  simplify(points, option)

  return calcPoint(points, option)
}

function calcPoint(points, opt){
  opt.count++
  let minArea = opt.minArea

  let res = points.filter(point => point.area >= minArea )

  if(opt.max !== undefined && res.length > opt.max){
    opt.minArea *= 2
  }else if(opt.min !== undefined && res.length < opt.min){
    opt.minArea = opt.minArea / 3 * 2
  }else{
    return res
  }

  return opt.count <= 10 ? calcPoint(points, opt) : res
}

function simplify(points, opt) {
  let heap = minHeap(), maxArea = 0, triangle, triangles = [];

  for (let i = 1, n = points.length - 1; i < n; ++i) {
    triangle = points.slice(i - 1, i + 2);
    //面积不为0，赋值给triangle[1].area  ==> x, y, area
    if (triangle[1].area = area(triangle, opt)) {
      triangles.push(triangle);
      heap.push(triangle);
    }
  }

  //记录上一个、下一个，形成链表
  for (let i = 0, n = triangles.length; i < n; ++i) {
    triangle = triangles[i];
    triangle.previous = triangles[i - 1];
    triangle.next = triangles[i + 1];
  }

  while (triangle = heap.pop()) {
    //如果当前点的面积小于要消除的上一点的面积，则使用后者的面积。这样可以确保在不消除以前消除的点的情况下不能消除当前点。
    if (triangle[1].area < maxArea) triangle[1].area = maxArea;
    else maxArea = triangle[1].area;

    if (triangle.previous) {
      triangle.previous.next = triangle.next;
      triangle.previous[2] = triangle[2];
      update(triangle.previous);
    } else {
      triangle[0].area = triangle[1].area;
    }

    if (triangle.next) {
      triangle.next.previous = triangle.previous;
      triangle.next[0] = triangle[0];
      update(triangle.next);
    } else {
      triangle[2].area = triangle[1].area;
    }
  }

  function update(triangle) {
    heap.remove(triangle);
    triangle[1].area = area(triangle, opt);
    heap.push(triangle);
  }

  return points;
}

function compare(a, b) {
  return a[1].area - b[1].area;
}

function minHeap() {
  let heap = {}, array = [];

  heap.push = function(...args) {
    for (let i = 0, n = args.length; i < n; ++i) {
      let object = args[i];
      up(object.index = array.push(object) - 1);
    }
    return array.length;
  };

  heap.pop = function() {
    let removed = array[0], object = array.pop();
    if (array.length) {
      array[object.index = 0] = object;
      down(0);
    }
    return removed;
  };

  heap.remove = function(removed) {
    let i = removed.index, object = array.pop();
    if (i !== array.length) {
      array[object.index = i] = object;
      (compare(object, removed) < 0 ? up : down)(i);
    }
    return i;
  };

  function up(i) {
    let object = array[i];
    while (i > 0) {
      let up = ((i + 1) >> 1) - 1, parent = array[up];
      if (compare(object, parent) >= 0) break;
      array[parent.index = i] = parent;
      array[object.index = i = up] = object;
    }
  }

  function down(i) {
    let object = array[i];
    while (true) {
      let right = (i + 1) << 1,
          left = right - 1,
          down = i,
          child = array[down];
      if (left < array.length && compare(array[left], child) < 0) child = array[down = left];
      if (right < array.length && compare(array[right], child) < 0) child = array[down = right];
      if (down === i) break;
      array[child.index = i] = child;
      array[object.index = i = down] = object;
    }
  }

  return heap;
}

function area(t, opt) {
  let s = triangleArea(t)
  if(opt.method == 'weighted'){
    let cos = cosine(t[0][0], t[0][1], t[1][0], t[1][1], t[2][0], t[2][1]);
    let k = opt && opt.weighting ? opt.weighting : 0.7
    return weight(cos, k) * s;
  }
  //effective

  return s
}  

function triangleArea(t){
  return Math.abs((t[0][0] - t[2][0]) * (t[1][1] - t[0][1]) - (t[0][0] - t[1][0]) * (t[2][1] - t[0][1]));
}

function cosine(ax, ay, bx, by, cx, cy) {
  var den = distance2D(ax, ay, bx, by) * distance2D(bx, by, cx, cy),
      cos = 0;
  if (den > 0) {
    cos = ((ax - bx) * (cx - bx) + (ay - by) * (cy - by)) / den;
    if (cos > 1) cos = 1; // handle fp rounding error
    else if (cos < -1) cos = -1;
  }
  return cos;
}
function distance2D(ax, ay, bx, by) {
  var dx = ax - bx,
      dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

// Weight triangle area by inverse cosine
// Standard weighting favors 90-deg angles; this curve peaks at 120 deg.
function weight(cos, k) {
  return -cos * k + 1;
};
