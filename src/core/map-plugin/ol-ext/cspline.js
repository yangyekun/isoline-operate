
import createCurveData from '../smooth/CubicSpline'
//import createCurve from '../smooth/CubicBezierP3.1'
//import createCurve2 from '../smooth/CubicBezierP2'
import createCurve3 from '../smooth/CubicBezierP3'
import CatmullRomCurve3 from '../smooth/CatmullRomCurve3'
import CatmullRomCurve from '../smooth/CatmullRomCurve'
//import SplineCurve from '../smooth/SplineCurve'
//import cardinalCurve from '../smooth/cardinal_spline' //变形
import HermiteCurve from '../smooth/HermiteCurve'
import LagrangeCurve from '../smooth/LagrangeCurve'
//import ParabolicCurve from '../smooth/ParabolicCurve'
//import AitkenCurve from '../smooth/AitkenCurve'
import AkimaCurve from '../smooth/AkimaCurve'


ol.geom.Geometry.prototype.cspline = function (options) { // Calculate cspline
	if (this.calcCSpline_) {
		if (this.csplineGeometryRevision != this.getRevision() ||
			this.csplineOption != JSON.stringify(options)) {
			this.csplineGeometry_ = this.calcCSpline_(options)
			this.csplineGeometryRevision = this.getRevision();
			this.csplineOption = JSON.stringify(options);
		}
		return this.csplineGeometry_;
	}
	// Default do nothing
	else {
		return this;
	}
}
ol.geom.GeometryCollection.prototype.calcCSpline_ = function (options) {
	var g = [],
		g0 = this.getGeometries();
	for (var i = 0; i < g0.length; i++) {
		g.push(g0[i].cspline(options));
	}
	return new ol.geom.GeometryCollection(g);
}
ol.geom.MultiLineString.prototype.calcCSpline_ = function (options) {
	var g = [],
		lines = this.getLineStrings();
	for (var i = 0; i < lines.length; i++) {
		g.push(lines[i].cspline(options).getCoordinates());
	}
	return new ol.geom.MultiLineString(g);
}
ol.geom.Polygon.prototype.calcCSpline_ = function (options) {
	var g = [],
		g0 = this.getCoordinates();
	for (var i = 0; i < g0.length; i++) {
		g.push((new ol.geom.LineString(g0[i])).cspline(options).getCoordinates());
	}
	return new ol.geom.Polygon(g);
}
ol.geom.MultiPolygon.prototype.calcCSpline_ = function (options) {
	var g = [],
		g0 = this.getPolygons();
	for (var i = 0; i < g0.length; i++) {
		g.push(g0[i].cspline(options).getCoordinates());
	}
	return new ol.geom.MultiPolygon(g);
}
/**
 */
ol.geom.LineString.prototype.calcCSpline_ = function (options) {
	if (!options) options = {};
	let line = this.getCoordinates();
	if(line.length < 3)return this;

	let option = Object.assign({}, options)
	option.tension = typeof options.tension === "number" ? options.tension : 0.6;
	
	let pts = line.slice(0);

	// The algorithm require a previous and next point to the actual point array.
	// Check if we will draw closed or open curve.
	// If closed, copy end points to beginning and first points to end
	// If open, duplicate first points to befinning, end points to end
	let closed = HeadTailSame(pts)
	let cspline = Number(option.cspline)
	option.closed = closed
	//三次贝塞尔，有些点和插入的点斜率基本为0，导致平滑后还是直线。主要出现在非闭合线上，暂时用别的方法了
	if(!option.closed && cspline == 2){
		cspline = 3
	}
	if(cspline == 3){
		option.curveType = 'centripetal' // centripetal 向心 chordal  catmullrom
		closed && pts.pop()
	}else{
		option.resolution = option.resolution || (this.getLength() / line.length / (option.pointsPerSeg || 10));
		if (![7, 8, 9, 10, 11].includes(cspline)) {
			pts.unshift(closed ? line[line.length - 2] : line[0]);
			pts.push(closed ? line[1] : line[line.length - 1]);
		}
	}
	
	let res
	switch(cspline){
		case 1: res = createCurveData(pts, option); break;
		case 2: res = createCurve3(pts, option); break;
		case 3: res = CatmullRomCurve3(pts, option); break; //SplineCurve
		case 4: res = CatmullRomCurve(pts, option); break; 
		//case 5: res = cardinalCurve(pts, option); break; 
		case 6: res = HermiteCurve(pts, option); break; 
		case 7: res = LagrangeCurve(pts, option); break; 
		//case 8: res = ParabolicCurve(pts, option); break; 
		//case 9: res = AitkenCurve(pts, option); break; 
		case 10: res = AkimaCurve(pts, option); break; 
		//case 11: res = NewtonCurve(pts, option); break; 
		default: res = []
	}
	return new ol.geom.LineString(res);
}

function HeadTailSame(points){
	var num = points.length - 1;
	return points[0][0] == points[num][0] && points[0][1] == points[num][1]
}