'use strict';
//维斯瓦林厄姆·怀亚特(Visvalingam-Whyatt)
//保留有效面积 (Visvalingam-Whyatt) 算法，可通过识别每个折点的有效三角形面积来指导移除折点以简化线，同时尽可能多地保留特性。
//容差面积是由三个相邻折点定义的有效三角形的面积。


  


//--------------------
function PointObj(index, coords) {
	this.index = index;
	this.coords = coords;
	this.area = 0;
	this.needsrefresh = true;
};

PointObj.prototype.setArea = function (previousP, nextP) {
	if (!this.area || this.needsrefresh) {
    this.area = area([previousP.coords, this.coords, nextP.coords, previousP.coords])
		this.needsrefresh = false;
	}
};

function area(t) {
  return Math.abs((t[0][0] - t[2][0]) * (t[1][1] - t[0][1]) - (t[0][0] - t[1][0]) * (t[2][1] - t[0][1]));
}

function min(pointArray, fn){
	let m = Infinity, n = 0
	for(let i = 1, j = pointArray.length - 1; i < j; i++){
		if(pointArray[i].area < m){
			m = pointArray[i].area
			n = i
		}
	}

	return pointArray[n]
}

function getPointAreas(pointArray) {
	var lastIndex = pointArray.length - 1

  pointArray.forEach(function (pointObj, index) {
		pointObj.index = index;
	});

	for (var i = 1; i < lastIndex; i++) {
		pointArray[i].setArea(pointArray[i - 1], pointArray[i + 1]);
	}
};

function removePointWithMinArea(pointArray, minArea) {
	let lastIndex = pointArray.length - 1

	getPointAreas(pointArray);

	if(minArea){
		pointArray = pointArray.filter(function (pointObj, index) {
			if(index == 0 || index == lastIndex){
				return true
			}
			if(pointObj.area <= minArea){
				pointArray[index - 1].needsrefresh = true;
				pointArray[index + 1].needsrefresh = true;
				return false
			}
			return true
		});
	}else{
		var pointWithSmallerArea = min(pointArray);
		pointArray[pointWithSmallerArea.index - 1].needsrefresh = true;
		pointArray[pointWithSmallerArea.index + 1].needsrefresh = true;

		pointArray = pointArray.filter(function (pointObj) {
			return pointObj.index !== pointWithSmallerArea.index;
		});
	}

	return pointArray;
};


export default function simplify_vw(pointArray, option) {
	let minArea = option.minArea
	let min = option.min
	let max = option.max
	//percentage: 0.1,

	pointArray = pointArray.map((item, index) => new PointObj(index, item))

	console.time()
	if(minArea){
		let count = 0, res = pointArray
		while((res.length > max || res.length < min) && count < 10){
			count++
			res = removePointWithMinArea(pointArray, minArea);
			if(max !== undefined && res.length > max){
				minArea *= 2
			}else if(min !== undefined && res.length < min){
				minArea = minArea / 3 * 2
			}
		}
		pointArray = res
	}else{
		while (pointArray.length > max) {
			pointArray = removePointWithMinArea(pointArray);
		}
	}
	console.timeEnd()

	var coords = pointArray.map(function (pointObj) {
		return pointObj.coords;
	});

	return coords
};
