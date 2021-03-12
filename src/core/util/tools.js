'use strict';

const tools = function(){
	function bounds(origin, form, to) {
		if(typeof origin == 'string'){
			origin = origin.split(",");
		}
		if(!to){
			to = form || "EPSG:3857"
			form = "EPSG:4326"
		}
        
		let arr = [], i = 0, l = origin.length
		if(Array.isArray(origin[0])){
			for(;i < l; i++){
				arr.push( bounds(origin[i], form, to) )
			}
		}else{
			for(;i < l; i += 2){
				arr = arr.concat( ol.proj.transform( [ +origin[i] , +origin[i+1] ], form, to) )
			}
		}
        
		return arr;
	} 
	
	//检测浏览器
	function getExplorerInfo() {
		let t = window.navigator.userAgent.toLowerCase();
		return 0 <= t.indexOf("msie") ? { //ie < 11
			type: "IE",
			version: Number(t.match(/msie ([\d]+)/)[1])
		} : !!t.match(/trident\/.+?rv:(([\d.]+))/) ? { // ie 11
			type: "IE",
			version: 11
		} : 0 <= t.indexOf("edge") ? {
			type: "Edge",
			version: Number(t.match(/edge\/([\d]+)/)[1])
		} : 0 <= t.indexOf("firefox") ? {
			type: "Firefox",
			version: Number(t.match(/firefox\/([\d]+)/)[1])
		} : 0 <= t.indexOf("chrome") ? {
			type: "Chrome",
			version: Number(t.match(/chrome\/([\d]+)/)[1])
		} : 0 <= t.indexOf("opera") ? {
			type: "Opera",
			version: Number(t.match(/opera.([\d]+)/)[1])
		} : 0 <= t.indexOf("Safari") ? {
			type: "Safari",
			version: Number(t.match(/version\/([\d]+)/)[1])
		} : {
			type: t,
			version: -1
		}
	}
	
	//地图图层加载公共方法
	function addImageMapLayer(opt){
		addWaterMapLayer(opt, 'Image')
	}
	function addVectorMapLayer(opt){
		addWaterMapLayer(opt, 'Vector')
	}
	function addTileMapLayer(opt){
		addWaterMapLayer(opt, 'Tile')
	}

	function addWaterMapLayer(opt, type){
		//map,lname,source,type,zIndex,visible,style
		opt = Object.assign({
			name: opt.type,
			title: opt.type,
			type: opt.type,
			//opacity: 1,
			visible: true,
			zIndex: 5
		},opt)
		let lay = opt.lname, map, parent = opt.parent;
		delete opt.lname;
		delete opt.parent;

		if(parent[lay]){//有Layer
			parent[lay].setSource(opt.source)
			parent[lay].setVisible(opt.visible)
		}else{
			map = opt.map;
			delete opt.map;
			parent[lay] = new ol.layer[ type ](opt);
			map.addLayer(parent[lay]);
		}
	}

	//判断两个点是否相等
	function handSame(point1, point2){
		return point1[0] == point2[0] && point1[1] == point2[1]
	}
	//求取两个点之间的距离
	function getDistance(point1, point2){
		return Math.sqrt( Math.pow(point1[0] - point2[0], 2) + Math.pow(point1[1] - point2[1], 2), 2)
	}
	//判断一条线是顺时针还是逆时针
	function isClockwise(line){
		//console.time()
		let length = line.length
		let d = 0

		if(length.length < 3)return d;

		//如果不是闭合线，则改为闭合线
		if(!handSame(line[0], line[length - 1])){
			length = (line = line.slice()).push(line[0]);
		}
		//line = bounds(line, "USER:00001", "EPSG:4326")
		//console.log(line)

		//沿着多边形的边求曲线积分,若积分为正,则是沿着边界曲线正方向(逆时针),反之为顺时针
		//最后一个点是开始点，只参与末尾点(倒数第二个点)的计算，不单独计算
		for(var i = 0; i < length - 1; i++){
			d += -0.5 * (line[i + 1][0] - line[i][0]) * (line[i + 1][1] + line[i][1])
		}

		//console.timeEnd()
		//return d < 0 ? '顺时针' : d > 0 ? '逆时针' : d
		return d
	}

	function HeadTailSame(originPoint, start, end){
		start = start === undefined ? 0 : start
		end = end === undefined ? (originPoint.length - 1) : end
		return originPoint[start][0] == originPoint[end][0] && originPoint[start][1] == originPoint[end][1]
	}

	return {
		bounds,

		getExplorerInfo,

		addImageMapLayer,
		addVectorMapLayer,
		addTileMapLayer,
		addWaterMapLayer,

		handSame,
		getDistance,
		isClockwise,
		HeadTailSame

	}
}()

export default tools