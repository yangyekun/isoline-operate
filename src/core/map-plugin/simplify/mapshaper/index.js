'use strict';

//代码来自mapshaper中的实现
//https://github.com/mbloch/mapshaper/blob/master/src/simplify/mapshaper-visvalingam.js
//https://github.com/mbloch/mapshaper/blob/master/src/commands/mapshaper-simplify.js

import DouglasPeucker from './DouglasPeucker'
import Visvalingam from './Visvalingam'

export default function simplifyPaths(points, opts) {
  let simplify = getSimplifyFunction(opts);
  let kk = [], xx = [], yy = []
  points.forEach(item => {
    kk.push(0)
    xx.push(item[0])
    yy.push(item[1])
  })
  simplify(kk, xx, yy);

  let skk = quicksort(kk.slice(), false)
  //console.log(kk, skk)

  let minarea = skk[opts.count || 10]

  let res = []
  kk.forEach((area, index) => {
    if (area > minarea) {
      res.push([xx[index], yy[index]])
    }
  })

  return res
}

function getSimplifyFunction(opts) {
  var f;
  if (opts.method == 'dp') {
    //道格拉斯 保留关键点抽稀
    f = DouglasPeucker.calcArcData;
  } else if (opts.method == 'visvalingam') {
    //维斯瓦林厄姆·怀亚特(Visvalingam-Whyatt)
    //保留有效面积 (Visvalingam-Whyatt) 算法，可通过识别每个折点的有效三角形面积来指导移除折点以简化线，同时尽可能多地保留特性。
    //容差面积是由三个相邻折点定义的有效三角形的面积。
    //Visvalingam / effective  通用 未加权
    f = Visvalingam.getEffectiveAreaSimplifier();
  } else if (opts.method == 'weighted_visvalingam') {
    //Visvalingam / weighted
    //根据三角形形状进行了加权，三角形越偏离等边三角形，则它的重量越大，被移除的可能性越小
    f = Visvalingam.getWeightedSimplifier(opts);
  } else {
    throw new Error('Unsupported simplify method:', opts.method);
  }
  return f;
}


// Generic in-place sort (null, NaN, undefined not handled)
function quicksort(arr, asc) {
  quicksortPartition(arr, 0, arr.length - 1);
  if (asc === false) Array.prototype.reverse.call(arr); // Works with typed arrays
  return arr;
}

// Moved out of quicksort() (saw >100% speedup in Chrome with deep recursion)
function quicksortPartition(a, lo, hi) {
  var i = lo,
    j = hi,
    pivot, tmp;
  while (i < hi) {
    pivot = a[lo + hi >> 1]; // avoid n^2 performance on sorted arrays
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) {
        tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
        i++;
        j--;
      }
    }
    if (lo < j) quicksortPartition(a, lo, j);
    lo = i;
    j = hi;
  }
}