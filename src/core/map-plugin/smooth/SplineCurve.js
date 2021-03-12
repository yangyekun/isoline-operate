'use strict';

//样条曲线  从一系列的点中，创建一个平滑的二维样条曲线。
export default function SplineCurve(originPoint, option) {
  //分割曲线的数量
  let divisions = option.pointsPerSeg || 5
  const points = [];

  for (let d = 0; d <= divisions; d++) {
    points.push(getPoint(originPoint, d / divisions, option));
  }

  return points;
}

function getPoint( points, t ) {
  //type = 'SplineCurve'

	const p = ( points.length - 1 ) * t;

	const intPoint = Math.floor( p );
	const weight = p - intPoint;

	const p0 = points[ intPoint === 0 ? intPoint : intPoint - 1 ];
	const p1 = points[ intPoint ];
	const p2 = points[ intPoint > points.length - 2 ? points.length - 1 : intPoint + 1 ];
	const p3 = points[ intPoint > points.length - 3 ? points.length - 1 : intPoint + 2 ];

	return [
		CatmullRom( weight, p0[0], p1[0], p2[0], p3[0] ),
		CatmullRom( weight, p0[1], p1[1], p2[1], p3[1] )
  ];
};

function CatmullRom( t, p0, p1, p2, p3 ) {
	const v0 = ( p2 - p0 ) * 0.5;
	const v1 = ( p3 - p1 ) * 0.5;
	const t2 = t * t;
	const t3 = t * t2;
	return ( 2 * p1 - 2 * p2 + v0 + v1 ) * t3 + ( - 3 * p1 + 3 * p2 - 2 * v0 - v1 ) * t2 + v0 * t + p1;
}