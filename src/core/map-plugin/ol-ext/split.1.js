/* 切割交互 */
ol.interaction.Split = function (options) {
	if (!options) options = {};
	ol.interaction.Interaction.call(this,
		{
			handleEvent: function (e) {
				//console.log(e.type)
				switch (e.type) {
					//case "singleclick": //这里屏蔽掉，singleclick click同时开启，会造成响应重复，代码运行两次，有问题
					case "click":
						return this.handleDownEvent(e);
					case "pointermove":
						return this.handleMoveEvent(e);
					default:
						return true;
				}
				//return true;
			}
		});
	// Snap distance (in px)
	this.snapDistance_ = options.snapDistance || 16;
	// Split tolerance between the calculated intersection and the geometry
	this.tolerance_ = options.tolerance || 1e-10;
	// Cursor
	this.cursor_ = options.cursor;
	// List of source to split
	this.sources_ = options.sources ? (options.sources instanceof Array) ? options.sources : [options.sources] : [];
	if (options.features) {
		this.sources_.push(new ol.source.Vector({ features: options.features }));
	}
	// Get all features candidate
	this.filterSplit_ = options.filter || function () { return true; };
	// Default style
	var white = [255, 255, 255, 1];
	var blue = [0, 153, 255, 1];
	var width = 3;
	var fill = new ol.style.Fill({ color: 'rgba(255,255,255,0.4)' });
	var stroke = new ol.style.Stroke({
		color: '#3399CC',
		width: 1.25
	});
	var sketchStyle = new ol.style.Style({
		image: new ol.style.Circle({
			fill: fill,
			stroke: stroke,
			radius: 5
		}),
		fill: fill,
		stroke: stroke
	})
	var src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAB0UlEQVQ4T43TTYhNcRjH8c8zSDR52ZAFC7KYUXaUiVEmsVBiMQs7Tc25k/Ky8VLkJUlhgdS9MyxmRZakCIUaysxmZOWlJCVSLC2YR+feGeYy5L86/+f8nu/5/X//54TJq5ZzMaCI7qb6xKaag2baY2d8mShFk7A/O6QhYaPeuNf0biDXGfNI6lCJJ1MDLuVi073FsCJW/+buKVYZs1BffJwaUFar+VDoFLbqjRt1YX9ukW5Kd1Ri82Rw8xEagHbhGV4qoq0uruUoyuc2Rbz+N6DRcB67pR1apHQVpxVx6Pdw/3TQAMyQyhAXCYlP5uvUHd//D1CqLuQcM72SZgkrFFGG+8ea2sGErJbP0aKI9innAn8HVPMATo03nlGJg393cD2n+ewEerDwpzDdrTsIXZOaP+CK9446Ft8aDmq5D+eky8IQjmCZ0CO1oryV18ac1GIl9kr7VeLsBOCp9E4lto8PznrpgbQercItYbXeGB7/4DVpiUp0NADVfCx8VcSG8f0a4bEZFhgz23dvmiazmvfrukp0NQD9uUm6XR+Y8ALb6gEXUdotjzgiLcVFLEfpdK1KjPy6hVruko4L8zCIw4p4Xwc0frIChTQqHdUXZVZ+AGsHlxHddN9JAAAAAElFTkSuQmCC'
	var lineStyle = options.lineStyle || new ol.style.Style({
		image: new ol.style.Circle({
			radius: 2 * width,
			fill: new ol.style.Fill({
				color: blue
			}),
			stroke: new ol.style.Stroke({
				color: white,
				width: width / 2
			})
		}),
		stroke: new ol.style.Stroke({
			color: blue,
			width: width
		})
	})
	
	// Create a new overlay for the sketch
	var self = this
	this.overlayLayer_ = new ol.layer.Vector({
		source: new ol.source.Vector({
			useSpatialIndex: false
		}),
		name: 'Split overlay',
		displayInLayerSwitcher: false,
		style: function (f) {
			//return f._sketch_ ? sketchStyle : featureStyle

			return f.type == 'Pointe' ? new ol.style.Style({
				image: new ol.style.Icon({
					src: src,
					//size: [16, 32],
					rotation: self.rotation,
					//opacity: .8,
				})
			}) : f._sketch_ ? sketchStyle : lineStyle
		}
	});
	this.overlayLayer2_ = new ol.layer.Vector({
		source: new ol.source.Vector({
			useSpatialIndex: false
		}),
		name: 'Split overlay2',
		displayInLayerSwitcher: false,
		style: new ol.style.Style({
			stroke: new ol.style.Stroke({
				color: blue,
				width: width,
				lineDash: [1, 5]
			})
		})
	});
};
ol.inherits(ol.interaction.Split, ol.interaction.Interaction);
/**
 * Remove the interaction from its current map, if any,  and attach it to a new
 * map, if any. Pass `null` to just remove the interaction from the current map.
 * @param {ol.Map} map Map.
 * @api stable
 */
ol.interaction.Split.prototype.setMap = function (map) {
	if (this.getMap()) {
		this.getMap().removeLayer(this.overlayLayer_)
		this.getMap().removeLayer(this.overlayLayer2_)
	};
	ol.interaction.Interaction.prototype.setMap.call(this, map);
	this.overlayLayer_.setMap(map);
	this.overlayLayer2_.setMap(map);
};

//setActive
ol.interaction.Split.prototype.setActive = function (active) {
	if(this.overlayLayer_){
		this.overlayLayer_.getSource().clear();
	}
	if(this.overlayLayer2_){
		this.overlayLayer2_.getSource().clear();
	}
	this.startCurrent = null
	ol.interaction.Interaction.prototype.setActive.call(this, active)
}

/** Get closest feature at pixel
 * @param {ol.Pixel} 
 * @return {ol.feature} 
 * @private
 */
ol.interaction.Split.prototype.getClosestFeature = function (e) {
	var f, c, g, d = this.snapDistance_ + 1;
	for (var i = 0; i < this.sources_.length; i++) {
		var source = this.sources_[i];
		f = source.getClosestFeatureToCoordinate(e.coordinate);
		if (f && f.getGeometry().splitAt) {
			c = f.getGeometry().getClosestPoint(e.coordinate);
			g = new ol.geom.LineString([e.coordinate, c]);
			d = g.getLength() / e.frameState.viewState.resolution;
			break;
		}
	}
	if (d > this.snapDistance_) return false;
	else {	// Snap to node
		var coord = this.getNearestCoord(c, f.getGeometry().getCoordinates());
		var p = this.getMap().getPixelFromCoordinate(coord);
		if (ol.coordinate.dist2d(e.pixel, p) < this.snapDistance_) {
			c = coord;
		}
		//
		return { source: source, feature: f, coord: c, link: g, pixel: e.pixel };
	}
}
/** Get nearest coordinate in a list 
* @param {ol.coordinate} pt the point to find nearest
* @param {Array<ol.coordinate>} coords list of coordinates
* @return {ol.coordinate} the nearest coordinate in the list
*/
ol.interaction.Split.prototype.getNearestCoord = function (pt, coords) {
	var d, dm = Number.MAX_VALUE, p0;
	for (var i = 0; i < coords.length; i++) {
		d = ol.coordinate.dist2d(pt, coords[i]);
		if (d < dm) {
			dm = d;
			p0 = coords[i];
		}
	}
	return p0;
};
/**
 * @param {ol.MapBrowserEvent} evt Map browser event.
 * @return {boolean} `true` to start the drag sequence.
 */
ol.interaction.Split.prototype.handleDownEvent = function (evt) {	// Something to split ?
	var current = this.getClosestFeature(evt);

	var geometry, type, isTailSame = false
	if(current){
		geometry = current.feature.getGeometry()
		type = geometry.getType()
		switch(type){
			case "LineString": isTailSame = ol.coordinate.equal(geometry.getFirstCoordinate(), geometry.getLastCoordinate()); break;
			//case "MultiLineString": ;
			case "Polygon": isTailSame = true;
		}
	}
	
	if(this.startCurrent){
		if(isTailSame && this.startCurrent.current.feature == current.feature){ //结束
			this.startCurrent.coors.splice(-1, 1, current.coord)
		}else{ //追加点
			//this.startCurrent.coors.splice(-1, 0, evt.coordinate)
			this.startCurrent.coors.push(evt.coordinate)
			this.startCurrent.feature.getGeometry().setCoordinates(this.startCurrent.coors)
			return false
		}
	}else if(isTailSame){
		//赋值 this.startCurrent
		var coors = [current.coord, evt.coordinate]
		this.startCurrent = {
			coors: coors,
			feature: new ol.Feature({
				geometry: new ol.geom.LineString(coors)
			}),
			current: current
		}
		var source = this.overlayLayer2_.getSource()
		source.clear();
		source.addFeature(this.startCurrent.feature)
		return false
	}

	//结束
	if (current) {
		var self = this;
		self.overlayLayer_.getSource().clear();
		self.overlayLayer2_.getSource().clear();
		var pts = this.startCurrent ? [this.startCurrent.current.coord, current.coord] : [current.coord]
		var split = current.feature.getGeometry().splitAt(pts, this.tolerance_);

		if (split.length > 1) {
			if(isTailSame){
				var coors = this.startCurrent.coors
				var line1, line2

				if(!ol.coordinate.equal(coors[0], split[1][0])){
					line2 = coors.slice(0, -1).concat(split[1])
					coors.reverse()
					line1 = split[0].concat(coors.slice(1, -1))
				}else{
					line1 = split[0].concat(coors.slice(1, -1))
					coors.reverse()
					line2 = coors.slice(0, -1).concat(split[1])
				}

				if(split[2]){
					line1 = line1.concat(split[2])
				}

				split = [line1, line2]
			}

			var tosplit = [], i;
			for (i = 0; i < split.length; i++) {
				var f = current.feature.clone();
				f.getGeometry().setCoordinates(split[i])
				//f.setGeometry(split[i]);
				tosplit.push(f);
			}
			self.dispatchEvent({ type: 'beforesplit', original: current.feature, features: tosplit });
			current.source.dispatchEvent({ type: 'beforesplit', original: current.feature, features: tosplit });
			current.source.removeFeature(current.feature);
			for (i = 0; i < tosplit.length; i++) {
				current.source.addFeature(tosplit[i]);
			}
			self.dispatchEvent({ type: 'aftersplit', original: current.feature, features: tosplit });
			current.source.dispatchEvent({ type: 'aftersplit', original: current.feature, features: tosplit });

			if(this.startCurrent){
				this.startCurrent = null
			}
		}
	}
	return false;
};
ol.interaction.Split.prototype.getRotation = function(px1, px2){
	//求角度
	var a = px1[0] - px2[0]
	var b = px1[1] - px2[1]
	if(a == 0 && b == 0)return;
	//var rotation = Math.atan(a / b)// * 180 / Math.PI //计算弧度而不是角度
	var rotation = Math.atan2(a * -1, b);
	this.rotation = rotation
}
/**
 * @param {ol.MapBrowserEvent} evt Event.
 */
ol.interaction.Split.prototype.handleMoveEvent = function (e) {
	var map = e.map, osource = this.overlayLayer_.getSource();
	osource.clear();
	var current = this.getClosestFeature(e);
	if(this.startCurrent){
		this.startCurrent.coors.splice(-1, 1, e.coordinate)
		this.startCurrent.feature.getGeometry().setCoordinates(this.startCurrent.coors)
	}
	if (current && this.filterSplit_(current.feature) && (!this.startCurrent || this.startCurrent.current.feature == current.feature)) {
		var p, l;
		// Draw sketch
		osource.addFeature(current.feature);
		p = new ol.Feature(new ol.geom.Point(current.coord));
		p._sketch_ = true;
		p.type = 'Pointe'
		var px = this.getMap().getPixelFromCoordinate(current.coord);
		this.getRotation(current.pixel, px)
		osource.addFeature(p);
		//
		l = new ol.Feature(current.link);
		l._sketch_ = true;
		osource.addFeature(l);
		// move event
		this.dispatchEvent({
			type: 'pointermove',
			coordinate: e.coordinate,
			frameState: e.frameState,
			originalEvent: e.originalEvent,
			map: e.map,
			pixel: e.pixel,
			feature: current.feature,
			linkGeometry: current.link
		});
	} else {
		this.dispatchEvent(e);
	}
	var element = map.getTargetElement();
	if (this.cursor_) {
		if (current) {
			if (element.style.cursor != this.cursor_) {
				this.previousCursor_ = element.style.cursor;
				element.style.cursor = this.cursor_;
			}
		}
		else if (this.previousCursor_ !== undefined) {
			element.style.cursor = this.previousCursor_;
			this.previousCursor_ = undefined;
		}
	}
};


//根据一个点切割线段 / 面
ol.geom.Polygon.prototype.splitAt = 
ol.geom.LineString.prototype.splitAt = function (pt, tol) {
	var i;
	if (!tol) tol = 1e-10;
	
	var coors = this.getCoordinates();

	var result = this.getType() == 'LineString' ? [coors] : coors
	
	// Test if list of points
	if (pt && pt.length && Array.isArray(pt[0])) {
		for (i = 0; i < pt.length; i++) {
			var r = [];
			for (var k = 0; k < result.length; k++) {
				var ri = ol.coordinate.splitAt(result[k], pt[i], tol)
				r = r.concat(ri);
			}
			result = r;
		}
		return result;
	}
	
	return ol.coordinate.splitAt(result[0], pt, tol)
}

//根据一个点切割线段
ol.coordinate.splitAt = function(coors, point, tol){
  if(!coors || !coors.length) return []
  if(ol.coordinate.equal(point, coors[0]) || ol.coordinate.equal(point, coors[coors.length - 1])){
  	return [coors]
  }

  if(tol === undefined)tol = 1e-10;

	var ci = [coors[0]], ce = [];
	for (var i = 0; i < coors.length - 1; i++) {
		if (ol.coordinate.equal(coors[i], coors[i + 1])) continue;
    	// Extremity found
		if (ol.coordinate.equal(point, coors[i + 1])) {
			ci.push(point);
			ce = coors.slice(i + 1)
			return [ci, ce];
		}
		// Test alignement
		else {
			var d1, d2, split = false;
			if (coors[i][0] == coors[i + 1][0]) {
				d1 = (coors[i][1] - point[1]) / (coors[i][1] - coors[i + 1][1]);
				split = (coors[i][0] == point[0]) && (0 < d1 && d1 <= 1)
			} else if (coors[i][1] == coors[i + 1][1]) {
				d1 = (coors[i][0] - point[0]) / (coors[i][0] - coors[i + 1][0]);
				split = (coors[i][1] == point[1]) && (0 < d1 && d1 <= 1)
			} else {
				d1 = (coors[i][0] - point[0]) / (coors[i][0] - coors[i + 1][0]);
				d2 = (coors[i][1] - point[1]) / (coors[i][1] - coors[i + 1][1]);
				split = (Math.abs(d1 - d2) <= tol && 0 < d1 && d1 <= 1)
			}
			// point is inside the segment > split
			if (split) {
				ci.push(point);
				ce = [point].concat(coors.slice(i + 1))
				return [ci, ce];
			}
		}
		ci.push(coors[i + 1]);
	}
  
	return [coors]
}