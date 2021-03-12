'use strict';
//维斯瓦林厄姆·怀亚特(Visvalingam-Whyatt)
//保留有效面积 (Visvalingam-Whyatt) 算法，可通过识别每个折点的有效三角形面积来指导移除折点以简化线，同时尽可能多地保留特性。
//容差面积是由三个相邻折点定义的有效三角形的面积。
//Visvalingam / weighted
//根据三角形形状进行了加权，三角形越偏离等边三角形，则它的重量越大，被移除的可能性越小
//Visvalingam / effective  通用 未加权

//代码来自mapshaper中的实现
//https://github.com/mbloch/mapshaper/blob/master/src/simplify/mapshaper-visvalingam.js

var Visvalingam = {};
export default Visvalingam

import Heap from './heap'

Visvalingam.getArcCalculator = function(metric) {
  var heap = new Heap()

  function calc(b, c, d, xx, yy) {
    return metric(xx[b], yy[b], xx[c], yy[c], xx[d], yy[d]);
  };

  // Calculate Visvalingam simplification data for an arc
  // @kk (Float64Array|Array) Receives calculated simplification thresholds
  // @xx, @yy, (@zz) Buffers containing vertex coordinates
  return function calcVisvalingam(kk, xx, yy) {
    var arcLen = kk.length,
        prevArr = new Array(arcLen),
        nextArr = new Array(arcLen),
        val, maxVal = -Infinity,
        b, c, d; // indexes of points along arc

    // Initialize Visvalingam "effective area" values and references to
    //   prev/next points for each point in arc.
    for (c=0; c<arcLen; c++) {
      b = c-1;
      d = c+1;
      if (b < 0 || d >= arcLen) {
        val = Infinity; // endpoint maxVals
      } else {
        val = calc(b, c, d, xx, yy);
      }
      kk[c] = val;
      nextArr[c] = d;
      prevArr[c] = b;
    }
    heap.init(kk);

    // Calculate removal thresholds for each internal point in the arc
    //
    while (heap.size() > 0) {
      c = heap.pop(); // Remove the point with the least effective area.
      val = kk[c];
      if (val === Infinity) {
        break;
      }
      if (val < maxVal) {
        // don't assign current point a lesser value than the last removed vertex
        kk[c] = maxVal;
      } else {
        maxVal = val;
      }

      // Recompute effective area of neighbors of the removed point.
      b = prevArr[c];
      d = nextArr[c];
      if (b > 0) {
        val = calc(prevArr[b], b, d, xx, yy);
        heap.updateValue(b, val);
      }
      if (d < arcLen-1) {
        val = calc(b, d, nextArr[d], xx, yy);
        heap.updateValue(d, val);
      }
      nextArr[b] = d;
      prevArr[d] = b;
    }
  };
};

function triangleArea(ax, ay, bx, by, cx, cy) {
  var area = Math.abs(((ay - cy) * (bx - cx) + (by - cy) * (cx - ax)) / 2);
  return area;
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

// Is obj a valid number or NaN? (test if obj is type number)
function isNumber(obj) {
  return obj != null && obj.constructor == Number;
}

Visvalingam.standardMetric = triangleArea;

Visvalingam.getWeightedMetric = function(opts) {
  var weight = Visvalingam.getWeightFunction(opts);
  return function(ax, ay, bx, by, cx, cy) {
    var area = triangleArea(ax, ay, bx, by, cx, cy),
        cos = cosine(ax, ay, bx, by, cx, cy);
    return weight(cos) * area;
  };
};

Visvalingam.getWeightCoefficient = function(opts) {
  return opts && isNumber(opts && opts.weighting) ? opts.weighting : 0.7;
};

// Get a parameterized version of Visvalingam.weight()
Visvalingam.getWeightFunction = function(opts) {
  var k = Visvalingam.getWeightCoefficient(opts);
  return function(cos) {
    return -cos * k + 1;
  };
};

// Weight triangle area by inverse cosine
// Standard weighting favors 90-deg angles; this curve peaks at 120 deg.
Visvalingam.weight = function(cos) {
  var k = 0.7;
  return -cos * k + 1;
};

Visvalingam.getEffectiveAreaSimplifier = function() {
  var metric = Visvalingam.standardMetric;
  return Visvalingam.getPathSimplifier(metric);
};

Visvalingam.getWeightedSimplifier = function(opts) {
  var metric = Visvalingam.getWeightedMetric(opts)
  return Visvalingam.getPathSimplifier(metric);
};

Visvalingam.getPathSimplifier = function(metric) {
  return Visvalingam.scaledSimplify(Visvalingam.getArcCalculator(metric));
};

Visvalingam.scaledSimplify = function(f) {
  return function(kk, xx, yy) {
    f(kk, xx, yy);
    for (var i=1, n=kk.length - 1; i<n; i++) {
      // convert area metric to a linear equivalent
      kk[i] = Math.sqrt(kk[i]) * 0.65;
    }
  };
};