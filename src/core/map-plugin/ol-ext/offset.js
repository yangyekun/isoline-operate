/*	Copyright (c) 2016 Jean-Marc VIGLINO, 
	released under the CeCILL-B license (French BSD license)
	(http://www.cecill.info/licences/Licence_CeCILL-B_V1-en.txt).
*/
/** Offset interaction for offseting feature geometry
 * @constructor
 * @extends {ol.interaction.Pointer}
 * @fires offsetstart
 * @fires offsetting
 * @fires offsetend
 * @param {any} options
 *	@param {ol.layer.Vector | Array<ol.layer.Vector>} options.layers list of feature to transform 
 *	@param {ol.Collection.<ol.Feature>} options.features collection of feature to transform
 *	@param {ol.source.Vector | undefined} options.source source to duplicate feature when ctrl key is down
 *	@param {boolean} options.duplicate force feature to duplicate (source must be set)
 */
/* offset 偏移抵消 */
ol.interaction.Offset = function (options) {
	if (!options) options = {};
	// Extend pointer
	ol.interaction.Pointer.call(this, {
		handleDownEvent: this.handleDownEvent_,
		handleDragEvent: this.handleDragEvent_,
		//handleMoveEvent: this.handleMoveEvent_,
		handleUpEvent: this.handleUpEvent_
	});
	// Collection of feature to transform
	this.features_ = options.features;
	// List of layers to transform
	this.layers_ = options.layers ? (options.layers instanceof Array) ? options.layers : [options.layers] : null;
	// duplicate  translate
	this.duplicate = !!options.duplicate
	this.translate = !!options.translate
	this.source_ = options.source;
	this.filter_ =  options.filter;
	this.sourceFn = options.sourceFn;
	// init
	this.previousCursor_ = false;
};
ol.inherits(ol.interaction.Offset, ol.interaction.Pointer);
/**
 * Remove the interaction from its current map, if any,  and attach it to a new
 * map, if any. Pass `null` to just remove the interaction from the current map.
 * @param {ol.Map} map Map.
 * @api stable
 */
ol.interaction.Offset.prototype.setMap = function (map) {
	ol.interaction.Pointer.prototype.setMap.call(this, map);
};
/** Get Feature at pixel
 * @param {ol.MapBrowserEvent} evt Map browser event.
 * @return {any} a feature and the hit point
 * @private
 */
ol.interaction.Offset.prototype.getFeatureAtPixel_ = function (e) {
	var self = this;
	return this.getMap().forEachFeatureAtPixel(e.pixel,
		function (feature, layer) {
			var current;
			// feature belong to a layer
			if (self.layers_) {
				for (var i = 0; i < self.layers_.length; i++) {
					if (self.layers_[i] === layer) {
						current = feature;
						break;
					}
				}
			}
			// feature in the collection
			else if (self.features_) {
				self.features_.forEach(function (f) {
					if (f === feature) {
						current = feature
					}
				});
			}
			// Others
			else {
				current = feature;
			}
			if (self.filter_ && !self.filter_(feature, layer)){
				return false
			}
			if(!current){
				return false
			}
			// Only poygon or linestring or point
			let geo = current.getGeometry()
			var typeGeom = geo.getType();
			let coors = geo.getCoordinates()
			if (current && /Polygon|LineString|Point/.test(typeGeom)) {
				if (typeGeom === 'Polygon' && coors.length > 1) return false;
				return {
					feature: current,
					coordinates: coors,
					geom: geo.clone(),
					geomType: typeGeom
				}
				// test distance
				//getClosestPoint:将几何的最近点返回到传递点 coordinate。
				/* var p = current.getGeometry().getClosestPoint(e.coordinate);
				var dx = p[0] - e.coordinate[0];
				var dy = p[1] - e.coordinate[1];
				var d = Math.sqrt(dx * dx + dy * dy) / e.frameState.viewState.resolution;
				if (d < 5) {
					return {
						feature: current,
						hit: p,
						coordinates: current.getGeometry().getCoordinates(),
						geom: current.getGeometry().clone(),
						geomType: typeGeom
					}
				} else {
					return false;
				} */
			} else {
				return false;
			}
		}, { hitTolerance: 5 });
};
/**
 * @param {ol.MapBrowserEvent} e Map browser event.
 * @return {boolean} `true` to start the drag sequence.
 * @private
 */
ol.interaction.Offset.prototype.handleDownEvent_ = function (e) {
	this.current_ = this.getFeatureAtPixel_(e);
	if (this.current_) {
		// Save info
		this.coordinate_ = e.coordinate;
		var duplicate = this.duplicate || e.originalEvent.ctrlKey
		var translate = this.translate || e.originalEvent.altKey
		if ((this.source_ || this.sourceFn) && duplicate) {
			this.current_.feature = this.current_.feature.clone();
			if(this.source_){
				this.source_.addFeature(this.current_.feature);
			}else if(this.sourceFn){
				this.sourceFn(this.current_).addFeature(this.current_.feature);
			}
		} else {
			// Modify the current feature
			this.dispatchEvent({ type: 'modifystart', features: [this.current_.feature] });
		}
		this.dispatchEvent({ 
			type: 'offsetstart', 
			current: this.current_,
			feature: this.current_.feature, 
			coordinate: e.coordinate, 
			duplicate: duplicate,
			translate: translate
		});
		return true;
	} else {
		return false;
	}
};
/**
 * @param {ol.MapBrowserEvent} e Map browser event.
 * @private
 */
ol.interaction.Offset.prototype.handleDragEvent_ = function (e) {
	var duplicate = this.duplicate || e.originalEvent.ctrlKey
	var translate = this.translate || e.originalEvent.altKey
	if(translate){
		var deltaX = e.coordinate[0] - this.coordinate_[0];
		var deltaY = e.coordinate[1] - this.coordinate_[1];
		this.current_.feature.getGeometry().translate(deltaX, deltaY);
		this.coordinate_ = e.coordinate;
		this.dispatchEvent({ 
			type: 'offsetting', 
			feature: this.current_.feature, 
			deltaX: deltaX, deltaY: deltaY, 
			coordinate: e.coordinate, 
			duplicate: duplicate,
			translate: translate
		});
		return;
	}

	var p = this.current_.geom.getClosestPoint(e.coordinate);
	var d = ol.coordinate.dist2d(p, e.coordinate);
	var seg, v1, v2, offset;
	switch (this.current_.geomType) {
		case 'Polygon': {
			seg = ol.coordinate.findSegment(p, this.current_.coordinates[0]).segment;
			if (seg) {
				v1 = [seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]];
				v2 = [e.coordinate[0] - p[0], e.coordinate[1] - p[1]];
				if (v1[0] * v2[1] - v1[1] * v2[0] > 0) {
					d = -d;
				}
				offset = [];
				for (var i = 0; i < this.current_.coordinates.length; i++) {
					offset.push(ol.coordinate.offsetCoords(this.current_.coordinates[i], i == 0 ? d : -d));
				}
				this.current_.feature.setGeometry(new ol.geom.Polygon(offset));
			}
			break;
		}
		case 'LineString': {
			seg = ol.coordinate.findSegment(p, this.current_.coordinates).segment;
			if (seg) {
				v1 = [seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]];
				v2 = [e.coordinate[0] - p[0], e.coordinate[1] - p[1]];
				if (v1[0] * v2[1] - v1[1] * v2[0] > 0) {
					d = -d;
				}
				offset = ol.coordinate.offsetCoords(this.current_.coordinates, d);
				this.current_.feature.setGeometry(new ol.geom.LineString(offset));
			}
			break;
		}
		case 'Point' :{
			this.current_.feature.setGeometry(new ol.geom.Point(e.coordinate));
			break;
		}
		default: {
			break;
		}
	}
	this.dispatchEvent({ 
		type: 'offsetting', 
		feature: this.current_.feature, 
		offset: d, 
		segment: [p, e.coordinate], 
		coordinate: e.coordinate, 
		duplicate: duplicate,
		translate: translate
	});
};
/**
 * @param {ol.MapBrowserEvent} e Map browser event.
 * @private
 */
ol.interaction.Offset.prototype.handleUpEvent_ = function (e) {
	this.dispatchEvent({ type: 'offsetend', feature: this.current_.feature, coordinate: e.coordinate });
	this.current_ = false;
};
/**
 * @param {ol.MapBrowserEvent} e Event.
 * @private
 */
ol.interaction.Offset.prototype.handleMoveEvent_ = function (e) {
	var f = this.getFeatureAtPixel_(e);
	if (f) {
		if (this.previousCursor_ === false) {
			this.previousCursor_ = e.map.getTargetElement().style.cursor;
		}
		e.map.getTargetElement().style.cursor = 'pointer';
	} else {
		e.map.getTargetElement().style.cursor = this.previousCursor_;
		this.previousCursor_ = false;
	}
};