/*	Copyright (c) 2016 Jean-Marc VIGLINO, 
	released under the CeCILL-B license (French BSD license)
	(http://www.cecill.info/licences/Licence_CeCILL-B_V1-en.txt).
*/
/** Interaction split interaction for splitting feature geometry
 * @constructor
 * @extends {ol.interaction.Interaction}
 * @fires  beforesplit, aftersplit, pointermove
 * @param {olx.interaction.SplitOptions} 
 *	- source {ol.source.Vector|Array{ol.source.Vector}} a list of source to split (configured with useSpatialIndex set to true)
 *	- features {ol.Collection.<ol.Feature>} collection of feature to split
 *	- snapDistance {integer} distance (in px) to snap to an object, default 25px
 *	- cursor {string|undefined} cursor name to display when hovering an objet
 *	- filter {function|undefined} a filter that takes a feature and return true if it can be clipped, default always split.
 *	- featureStyle {ol.style.Style | Array<ol.style.Style> | false | undefined} Style for the selected features, choose false if you don't want feature selection. By default the default edit style is used.
 *	- sketchStyle {ol.style.Style | Array<ol.style.Style> | undefined} Style for the sektch features.
 *	- tolerance {function|undefined} Distance between the calculated intersection and a vertex on the source geometry below which the existing vertex will be used for the split.  Default is 1e-10.
 */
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
	this.snapDistance_ = options.snapDistance || 25;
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
};
ol.inherits(ol.interaction.Split, ol.interaction.Interaction);
/**
 * Remove the interaction from its current map, if any,  and attach it to a new
 * map, if any. Pass `null` to just remove the interaction from the current map.
 * @param {ol.Map} map Map.
 * @api stable
 */
ol.interaction.Split.prototype.setMap = function (map) {
	if (this.getMap()) this.getMap().removeLayer(this.overlayLayer_);
	ol.interaction.Interaction.prototype.setMap.call(this, map);
	this.overlayLayer_.setMap(map);
};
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
	if (current) {
		var self = this;
		self.overlayLayer_.getSource().clear();
		var split = current.feature.getGeometry().splitAt(current.coord, this.tolerance_);
		var i;
		if (split.length > 1) {
			var tosplit = [];
			for (i = 0; i < split.length; i++) {
				var f = current.feature.clone();
				f.setGeometry(split[i]);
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
	var map = e.map;
	this.overlayLayer_.getSource().clear();
	var current = this.getClosestFeature(e);
	if (current && this.filterSplit_(current.feature)) {
		var p, l;
		// Draw sketch
		this.overlayLayer_.getSource().addFeature(current.feature);
		p = new ol.Feature(new ol.geom.Point(current.coord));
		p._sketch_ = true;
		p.type = 'Pointe'
		var px = this.getMap().getPixelFromCoordinate(current.coord);
		this.getRotation(current.pixel, px)
		this.overlayLayer_.getSource().addFeature(p);
		//
		l = new ol.Feature(current.link);
		l._sketch_ = true;
		this.overlayLayer_.getSource().addFeature(l);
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


/** Split a lineString by a point or a list of points
 *	NB: points must be on the line, use getClosestPoint() to get one
* @param {ol.Coordinate | Array<ol.Coordinate>} pt points to split the line
* @param {Number} tol distance tolerance for 2 points to be equal
*/
ol.geom.LineString.prototype.splitAt = function (pt, tol) {
	var i;
	if (!pt) return [this];
	if (!tol) tol = 1e-10;
	// Test if list of points
	if (pt.length && pt[0].length) {
		var result = [this];
		for (i = 0; i < pt.length; i++) {
			var r = [];
			for (var k = 0; k < result.length; k++) {
				var ri = result[k].splitAt(pt[i], tol);
				r = r.concat(ri);
			}
			result = r;
		}
		return result;
	}
	// Nothing to do
	if (ol.coordinate.equal(pt, this.getFirstCoordinate())
		|| ol.coordinate.equal(pt, this.getLastCoordinate())) {
		return [this];
	}
	// Get
	var c0 = this.getCoordinates();
	var ci = [c0[0]];
	var c = [];
	for (i = 0; i < c0.length - 1; i++) {
		// Filter equal points
		if (ol.coordinate.equal(c0[i], c0[i + 1])) continue;
		// Extremity found
		if (ol.coordinate.equal(pt, c0[i + 1])) {
			ci.push(c0[i + 1]);
			c.push(new ol.geom.LineString(ci));
			ci = [];
		}
		// Test alignement
		else if (!ol.coordinate.equal(pt, c0[i])) {
			var d1, d2, split = false;
			if (c0[i][0] == c0[i + 1][0]) {
				d1 = (c0[i][1] - pt[1]) / (c0[i][1] - c0[i + 1][1]);
				split = (c0[i][0] == pt[0]) && (0 < d1 && d1 <= 1)
			} else if (c0[i][1] == c0[i + 1][1]) {
				d1 = (c0[i][0] - pt[0]) / (c0[i][0] - c0[i + 1][0]);
				split = (c0[i][1] == pt[1]) && (0 < d1 && d1 <= 1)
			} else {
				d1 = (c0[i][0] - pt[0]) / (c0[i][0] - c0[i + 1][0]);
				d2 = (c0[i][1] - pt[1]) / (c0[i][1] - c0[i + 1][1]);
				split = (Math.abs(d1 - d2) <= tol && 0 < d1 && d1 <= 1)
			}
			// pt is inside the segment > split
			if (split) {
				ci.push(pt);
				c.push(new ol.geom.LineString(ci));
				ci = [pt];
			}
		}
		ci.push(c0[i + 1]);
	}
	if (ci.length > 1) c.push(new ol.geom.LineString(ci));
	if (c.length) return c;
	else return [this];
}