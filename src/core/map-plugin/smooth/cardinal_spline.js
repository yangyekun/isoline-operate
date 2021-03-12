'use strict';

//cardinal样条曲线
/**
 * 通过给定的点数组绘制基数样条线。必须传入点
 * 基数样条线的点作为新数组返回
 *
 * points - 点数组
 * tension - tension = 0.5. 张力。通常在[0.0，1.0]之间，但可以超过
 * numOfSeg - numOfSeg = 20. 两点间插入的点数
 * close - close=false. 线段是否闭合
 */
//效果收尾需要处理，大体上和CatmullRomCurve一样

export default function cardinalCurve(points, option) {
  //该曲线是否闭合
  let close = option.closed
  //曲线的张力，默认为0.5。当type为catmullrom时，定义catmullrom的张力。
  let tension = (typeof option.tension === 'number') ? option.tension : 0.5;
  // options or defaults
  let numOfSeg = option.pointsPerSeg ? option.pointsPerSeg : 20;

  points = points.flat(2)
	var pts,					// clone point array
		res = [],
		l = points.length, i,
		cache = new Float32Array((numOfSeg+2)*4),
		cachePtr = 4;

	pts = points.slice(0);

	if (close) {
		pts.unshift(points[l - 1]); // insert end point as first point
		pts.unshift(points[l - 2]);
		pts.push(points[0], points[1]); // first point as last point
	}
	else {
		pts.unshift(points[1]);	// copy 1. point and insert at beginning
		pts.unshift(points[0]);
		pts.push(points[l - 2], points[l - 1]);	// duplicate end-points
	}

	// cache inner-loop calculations as they are based on t alone
	cache[0] = 1;

	for (i = 1; i < numOfSeg; i++) {

		var st = i / numOfSeg,
			st2 = st * st,
			st3 = st2 * st,
			st23 = st3 * 2,
			st32 = st2 * 3;

		cache[cachePtr++] =	st23 - st32 + 1;	// c1
		cache[cachePtr++] =	st32 - st23;		// c2
		cache[cachePtr++] =	st3 - 2 * st2 + st;	// c3
		cache[cachePtr++] =	st3 - st2;			// c4
	}

	cache[++cachePtr] = 1;

	// calc. points
	parse(pts, cache, l);

	if (close) {
		//l = points.length;
		pts = [];
		pts.push(points[l - 4], points[l - 3], points[l - 2], points[l - 1]); // second last and last
		pts.push(points[0], points[1], points[2], points[3]); // first and second
		parse(pts, cache, 4);
	}

	function parse(pts, cache, l) {

		for (var i = 2; i < l; i += 2) {

			var pt1 = pts[i],
				pt2 = pts[i+1],
				pt3 = pts[i+2],
				pt4 = pts[i+3],

				t1x = (pt3 - pts[i-2]) * tension,
				t1y = (pt4 - pts[i-1]) * tension,
				t2x = (pts[i+4] - pt1) * tension,
				t2y = (pts[i+5] - pt2) * tension;

			for (var t = 0; t <= numOfSeg; t++) {

				var c = t * 4;

				res.push(cache[c] * pt1 + cache[c+1] * pt3 + cache[c+2] * t1x + cache[c+3] * t2x,
						 cache[c] * pt2 + cache[c+1] * pt4 + cache[c+2] * t1y + cache[c+3] * t2y);
			}
		}
	}

  let data = []
  for(i = 0; i < res.length; i+=2){
    data.push([res[i], res[i + 1]])
  }
	return data;
};
