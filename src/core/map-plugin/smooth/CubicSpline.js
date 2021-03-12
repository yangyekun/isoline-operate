//平滑通过使用cardinal splines来绘制平滑的曲线。
//三次样条插值（Cubic Spline Interpolation）简称Spline插值，是通过一系列形值点的一条光滑曲线，数学上通过求解三弯矩方程组得出曲线函数组的过程。
//效果和CatmullRomCurve一样

export default function createCurveData(pts, options){
	var tension = options.tension;
	var scale = tension
	var resolution = options.resolution

	var res = [],
		x, y, // our x,y coords
		t1x, t2x, t1y, t2y, // tension vectors
		c1, c2, c3, c4, // cardinal points
		st, t, i; // steps based on num. of segments

	// 1. loop goes through point array
	// 2. loop goes through each segment between the 2 pts + 1e point before and after
	for (i = 1; i < (pts.length - 2); i++) {
		var d1 = dist2d(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
		var numOfSegments = Math.round(d1 / resolution);
		//console.log(d1, numOfSegments, resolution)
		var d = 1; // 平滑曲度相关，调节 tension
		//if (options.normalize) {
		if (options.normalize || numOfSegments <= 4) {
			d1 = dist2d(pts[i + 1][0], pts[i + 1][1], pts[i - 1][0], pts[i - 1][1]);
			var d2 = dist2d(pts[i + 2][0], pts[i + 2][1], pts[i][0], pts[i][1]);
			if (d1 < d2) d = d1 / d2;
			else d = d2 / d1;
			//console.log(d1)
		}
		//numOfSegments = numOfSegments <= 2 ? 0 : numOfSegments <= 4 ? (numOfSegments * 3) : numOfSegments
		numOfSegments = d1 < 1000 ? 0 : numOfSegments
		scale = numOfSegments < 2 ? tension / 8 : numOfSegments < 5 ? tension / 4 : numOfSegments < 10 ? tension / 2 : tension

		// calc tension vectors
		t1x = (pts[i + 1][0] - pts[i - 1][0]) * scale * d;
		t2x = (pts[i + 2][0] - pts[i][0]) * scale * d;
		t1y = (pts[i + 1][1] - pts[i - 1][1]) * scale * d;
		t2y = (pts[i + 2][1] - pts[i][1]) * scale * d;
		for (t = 0; t <= numOfSegments; t++) { // calc step
			st = t / numOfSegments;
			// calc cardinals
			c1 = 2 * Math.pow(st, 3) - 3 * Math.pow(st, 2) + 1;
			c2 = -(2 * Math.pow(st, 3)) + 3 * Math.pow(st, 2);
			c3 = Math.pow(st, 3) - 2 * Math.pow(st, 2) + st;
			c4 = Math.pow(st, 3) - Math.pow(st, 2);
			// calc x and y cords with common control vectors
			x = c1 * pts[i][0] + c2 * pts[i + 1][0] + c3 * t1x + c4 * t2x;
			y = c1 * pts[i][1] + c2 * pts[i + 1][1] + c3 * t1y + c4 * t2y;
			// store points in array
			if (x && y) res.push([x, y]);
		}
	}

	return res
}

function dist2d(x1, y1, x2, y2) {
	var dx = x2 - x1;
	var dy = y2 - y1;
	return Math.sqrt(dx * dx + dy * dy);
}